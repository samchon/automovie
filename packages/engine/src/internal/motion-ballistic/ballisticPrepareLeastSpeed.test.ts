import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ballisticPrepareLeastSpeed } from "./ballisticPrepareLeastSpeed";

describe("ballisticPrepareLeastSpeed", (): void => {
  const g: number = 9.8;
  const launch = ballisticPrepareLeastSpeed({ x: 0, y: -g, z: 0 });

  function landing(from: IAutoMovieVector3, velocity: IAutoMovieVector3, t: number): IAutoMovieVector3 {
    return {
      x: from.x + velocity.x * t,
      y: from.y + velocity.y * t - 0.5 * g * t * t,
      z: from.z + velocity.z * t,
    };
  }

  test("launches at 45 degrees with v^2 = g d on level ground", (): void => {
    const solved = launch({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 })!;
    const speed: number = Math.hypot(solved.velocity.x, solved.velocity.y, solved.velocity.z);
    assert.ok(Math.abs(speed * speed - g * 10) <= 1e-12);
    assert.ok(Math.abs(solved.velocity.x - solved.velocity.y) <= 1e-12);
  });

  test("reaches a raised target at the returned time with v^2 = g (h + sqrt(d^2 + h^2))", (): void => {
    const from: IAutoMovieVector3 = { x: 1, y: 2, z: -1 };
    const to: IAutoMovieVector3 = { x: 4, y: 6, z: 3 };
    const solved = launch(from, to)!;
    const speed: number = Math.hypot(solved.velocity.x, solved.velocity.y, solved.velocity.z);
    assert.ok(Math.abs(speed * speed - g * (4 + Math.hypot(5, 4))) <= 1e-12);
    const end: IAutoMovieVector3 = landing(from, solved.velocity, solved.time);
    for (const key of ["x", "y", "z"] as const) assert.ok(Math.abs(end[key] - to[key]) <= 1e-12);
  });

  test("throws straight up to just reach a point overhead and drops onto one below", (): void => {
    // v^2 = 2 g h overhead, reached when the speed is spent: t = v / g = 1 s.
    const up = launch({ x: 0, y: 0, z: 0 }, { x: 0, y: 4.9, z: 0 })!;
    assert.ok(up.velocity.x === 0 && up.velocity.z === 0);
    assert.ok(Math.abs(up.velocity.y - 9.8) <= 1e-12);
    assert.ok(Math.abs(up.time - 1) <= 1e-12);
    // A drop of h takes sqrt(2 h / g) = 1 s from rest.
    const down = launch({ x: 0, y: 0, z: 0 }, { x: 0, y: -4.9, z: 0 })!;
    assert.deepEqual(down.velocity, { x: 0, y: 0, z: 0 });
    assert.ok(Math.abs(down.time - 1) <= 1e-12);
  });

  test("has no launch onto its own point", (): void => {
    assert.equal(launch({ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 1 }), null);
  });
});

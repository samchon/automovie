import type { IAutoMovieMotionOscillator, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { oscillatorPreparePair } from "./oscillatorPreparePair";

describe("oscillatorPreparePair", () => {
  const near = (a: IAutoMovieVector3, b: IAutoMovieVector3, eps: number): boolean =>
    nclose(a.x, b.x, eps) && nclose(a.y, b.y, eps) && nclose(a.z, b.z, eps);
  const pair: IAutoMovieMotionOscillator.IPair = {
    frequency: 1,
    damping: 0.2,
    first: { mass: 1, value: { x: 0, y: 0, z: 0 }, rate: { x: 1, y: 0, z: 0 } },
    second: { mass: 3, value: { x: 2, y: 1, z: 0 }, rate: { x: 0, y: 0, z: -1 } },
    restOffset: { x: 1, y: 0, z: 0 },
  };

  test("starts at the given states and carries the centre of mass at constant velocity", () => {
    const response = oscillatorPreparePair(pair);
    const start = response.at(0);
    assert.ok(near(start.first.value, pair.first.value, 1e-15));
    assert.ok(near(start.second.rate, pair.second.rate, 1e-15));
    for (const t of [0.3, 1.1, 4]) {
      const { first, second } = response.at(t);
      const centre: IAutoMovieVector3 = {
        x: (first.value.x + 3 * second.value.x) / 4,
        y: (first.value.y + 3 * second.value.y) / 4,
        z: (first.value.z + 3 * second.value.z) / 4,
      };
      assert.ok(near(centre, { x: 1.5 + 0.25 * t, y: 0.75, z: -0.75 * t }, 1e-14), `${t}`);
      const momentum: IAutoMovieVector3 = {
        x: first.rate.x + 3 * second.rate.x,
        y: first.rate.y + 3 * second.rate.y,
        z: first.rate.z + 3 * second.rate.z,
      };
      assert.ok(near(momentum, { x: 1, y: 0, z: -3 }, 1e-14), `${t}`);
    }
  });

  test("settles the separation at the rest offset and bounds the initial extension", () => {
    const response = oscillatorPreparePair(pair);
    const { first, second } = response.at(60);
    assert.ok(near({ x: second.value.x - first.value.x, y: second.value.y - first.value.y, z: second.value.z - first.value.z }, pair.restOffset, 1e-12));
    // Extension (1, 1, 0) and relative rate (−1, 0, −1) at ω = 2π.
    assert.ok(nclose(response.extensionBound, Math.hypot(Math.SQRT2, Math.SQRT2 / (2 * Math.PI)), 1e-15));
  });

  test("refuses a non-positive mass", () => {
    assert.throws(() => oscillatorPreparePair({ ...pair, first: { ...pair.first, mass: 0 } }), /masses must be positive/);
  });
});

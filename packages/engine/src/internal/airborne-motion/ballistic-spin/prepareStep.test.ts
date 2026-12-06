import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareStep } from "./prepareStep";

describe("prepareStep", (): void => {
  const first = { position: { x: 1, y: 2, z: 3 }, velocity: { x: 4, y: 0, z: -2 } };
  const last = { position: { x: 5, y: 2, z: 1 }, velocity: { x: 0, y: 6, z: 2 } };
  const step = prepareStep(0.5, 2, first, last);
  const along = (s: number, key: keyof IAutoMovieVector3): number =>
    step.origin[key] + step.width * (step.velocity[key] * s + step.quadratic[key] * s * s + step.cubic[key] * s * s * s);
  const slope = (s: number, key: keyof IAutoMovieVector3): number =>
    step.velocity[key] + 2 * step.quadratic[key] * s + 3 * step.cubic[key] * s * s;

  test("keeps the start, width and both end states", (): void => {
    assert.equal(step.start, 0.5);
    assert.equal(step.width, 2);
    assert.equal(step.origin, first.position);
    assert.equal(step.velocity, first.velocity);
    assert.equal(step.terminal, last);
  });

  test("is the cubic Hermite matching both end positions and velocities", (): void => {
    for (const key of ["x", "y", "z"] as const) {
      assert.equal(along(0, key), first.position[key]);
      assert.equal(along(1, key), last.position[key]);
      assert.equal(slope(0, key), first.velocity[key]);
      assert.equal(slope(1, key), last.velocity[key]);
    }
  });
});

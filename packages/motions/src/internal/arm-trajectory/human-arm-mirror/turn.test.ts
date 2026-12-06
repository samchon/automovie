import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { flip } from "./flip";
import { turn } from "./turn";

const S: number = Math.SQRT1_2;

describe("turn", () => {
  test("conjugates a rotation by the x = 0 reflection: (x, -y, -z, w)", () => {
    assert.deepStrictEqual(turn({ x: 0.1, y: 0.2, z: 0.3, w: 0.9 }), { x: 0.1, y: -0.2, z: -0.3, w: 0.9 });
  });

  test("rotating a reflected vector by the turned rotation reflects the rotated vector", () => {
    // M R M = R' for the reflection M = diag(-1, 1, 1): a quarter turn about
    // z, about y and about x, and a general turn.
    const rotations: readonly IAutoMovieQuaternion[] = [
      { x: 0, y: 0, z: S, w: S },
      { x: 0, y: S, z: 0, w: S },
      { x: S, y: 0, z: 0, w: S },
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
    ];
    const v: IAutoMovieVector3 = { x: 0.3, y: -0.7, z: 1.1 };
    for (const q of rotations) {
      const expected: IAutoMovieVector3 = flip(AutoMovieEngineQuaternion.rotateVector(q, v));
      const actual: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turn(q), flip(v));
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(actual[axis] - expected[axis]) < 1e-12, axis);
    }
  });

  test("is its own inverse", () => {
    const q: IAutoMovieQuaternion = { x: -0.2, y: 0.4, z: 0.1, w: 0.89 };
    assert.deepStrictEqual(turn(turn(q)), q);
  });
});

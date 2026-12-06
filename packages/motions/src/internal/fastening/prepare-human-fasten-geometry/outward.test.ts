import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { testAffordance } from "../../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { outward } from "./outward";

const HALF: number = Math.SQRT1_2;

describe("outward", () => {
  test("carries the site's +Y through its frame's turn and ignores its place", () => {
    const rows: readonly [IAutoMovieQuaternion, IAutoMovieVector3][] = [
      [{ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: 1, z: 0 }],
      // A quarter turn about +Z carries +Y onto -X; about +X, onto +Z.
      [{ x: 0, y: 0, z: HALF, w: HALF }, { x: -1, y: 0, z: 0 }],
      [{ x: HALF, y: 0, z: 0, w: HALF }, { x: 0, y: 0, z: 1 }],
      // A half turn about +X reverses it.
      [{ x: 1, y: 0, z: 0, w: 0 }, { x: 0, y: -1, z: 0 }],
    ];
    for (const [rotation, expected] of rows)
      for (const translation of [
        { x: 0, y: 0, z: 0 },
        { x: 3, y: -4, z: 5 },
      ]) {
        const normal: IAutoMovieVector3 = outward(
          testAffordance("face", "surface", translation, rotation),
        );
        assert.ok(
          Math.hypot(
            normal.x - expected.x,
            normal.y - expected.y,
            normal.z - expected.z,
          ) < 1e-12,
          `${JSON.stringify(normal)} is not ${JSON.stringify(expected)}`,
        );
      }
  });
});

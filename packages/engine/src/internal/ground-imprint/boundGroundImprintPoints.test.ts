import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundGroundImprintPoints } from "./boundGroundImprintPoints";

describe("boundGroundImprintPoints", () => {
  test("spans the points' X and Z and ignores height", () => {
    assert.deepEqual(
      boundGroundImprintPoints([
        { x: 2, y: 9, z: -1 },
        { x: -3, y: -9, z: 4 },
        { x: 0.5, y: 0, z: 0 },
      ]),
      { left: -3, right: 2, near: -1, far: 4 },
    );
  });

  test("is an empty, inverted box for no points", () => {
    assert.deepEqual(boundGroundImprintPoints([]), {
      left: Infinity,
      right: -Infinity,
      near: Infinity,
      far: -Infinity,
    });
  });
});

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareBilinearFamily } from "./prepareBilinearFamily";

describe("prepareBilinearFamily", () => {
  const square = [
    { min: -90, max: 90 },
    { min: -90, max: 90 },
  ] as const;

  test("projects the anchor onto the rotation line x - y = 0", () => {
    // (40, 0) projects onto x = y at (20, 20).
    assert.deepEqual(prepareBilinearFamily(square, 1)(40, 0, 0), [{ x: 20, y: 20 }]);
  });

  test("projects the anchor onto the reflection line x + y = 0", () => {
    assert.deepEqual(prepareBilinearFamily(square, -1)(40, 0, 0), [{ x: 20, y: -20 }]);
  });

  test("reads both turns nearest the anchor", () => {
    // In [-180, 180]^2, (180, 0) lies halfway between x - y = 0 and x - y = 360.
    // The second line meets the box only at its corner (180, -180).
    assert.deepEqual(
      prepareBilinearFamily(
        [
          { min: -180, max: 180 },
          { min: -180, max: 180 },
        ],
        1,
      )(180, 0, 0),
      [
        { x: 90, y: 90 },
        { x: 180, y: -180 },
      ],
    );
  });

  test("finds no line through a box it misses", () => {
    // x - y spans [10, 30] here, which holds no multiple of 360.
    assert.deepEqual(
      prepareBilinearFamily(
        [
          { min: 20, max: 30 },
          { min: 0, max: 10 },
        ],
        1,
      )(25, 5, 0),
      [],
    );
  });

  test("refuses an anchor whose turn index is not a safe integer", () => {
    assert.equal(prepareBilinearFamily(square, 1)(1e300, 0, 0), null);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readNormalizedInverseAngle } from "./readNormalizedInverseAngle";

describe("readNormalizedInverseAngle", () => {
  const raw = { x: 9, y: 9, z: 9, w: 9 };

  test("measures from the conjugate of the given scalars", () => {
    // The conjugate of a quarter turn about +Z undoes the same turn.
    assert.equal(
      readNormalizedInverseAngle(0, 0, Math.SQRT1_2, Math.SQRT1_2, raw, {
        x: 0,
        y: 0,
        z: Math.SQRT1_2,
        w: Math.SQRT1_2,
      }),
      0,
    );
  });

  test("renormalizes scaled scalars", () => {
    // (0, 0, 2, 2) is the same quarter turn; the target is a half turn about +Z.
    const angle: number = readNormalizedInverseAngle(0, 0, 2, 2, raw, { x: 0, y: 0, z: 1, w: 0 });
    assert.ok(Math.abs(angle - Math.PI / 2) <= 4e-16, `${angle}`);
  });
});

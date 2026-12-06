import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalizedBasisRecord } from "./normalizedBasisRecord";

describe("normalizedBasisRecord", () => {
  test("builds a unit quaternion record from scalars", () => {
    assert.deepEqual(normalizedBasisRecord(2, 2, 2, 2), { x: 0.5, y: 0.5, z: 0.5, w: 0.5 });
    assert.deepEqual(normalizedBasisRecord(0, 0, 0, 3), { x: 0, y: 0, z: 0, w: 1 });
  });

  test("reads zero scalars as the identity", () => {
    assert.deepEqual(normalizedBasisRecord(0, 0, 0, 0), { x: 0, y: 0, z: 0, w: 1 });
  });
});

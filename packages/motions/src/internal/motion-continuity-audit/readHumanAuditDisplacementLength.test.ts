import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanAuditDisplacementLength } from "./readHumanAuditDisplacementLength";

describe("readHumanAuditDisplacementLength", () => {
  test("is the Euclidean length: (3, 4, 12) is 13 long, the zero vector 0", () => {
    assert.equal(readHumanAuditDisplacementLength({ x: 3, y: -4, z: 12 }), 13);
    assert.equal(readHumanAuditDisplacementLength({ x: 0, y: 0, z: 0 }), 0);
  });

  test("neither overflows nor underflows where the squares would", () => {
    assert.equal(readHumanAuditDisplacementLength({ x: 3e200, y: 4e200, z: 0 }), 5e200);
    assert.equal(readHumanAuditDisplacementLength({ x: 3e-200, y: 4e-200, z: 0 }), 5e-200);
  });
});

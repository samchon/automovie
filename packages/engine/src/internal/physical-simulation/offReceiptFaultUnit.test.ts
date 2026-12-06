import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { RECEIPT_FAULT_NORMAL_TOLERANCE } from "./RECEIPT_FAULT_NORMAL_TOLERANCE";
import { offReceiptFaultUnit } from "./offReceiptFaultUnit";

describe("offReceiptFaultUnit", () => {
  test("accepts a unit normal within the tolerance", () => {
    assert.equal(offReceiptFaultUnit({ x: 0, y: 1, z: 0 }), false);
    assert.equal(offReceiptFaultUnit({ x: 0.6, y: 0.8, z: RECEIPT_FAULT_NORMAL_TOLERANCE / 10 }), false);
  });

  test("flags a normal whose length strays past the tolerance", () => {
    assert.equal(offReceiptFaultUnit({ x: 0, y: 1 + 2 * RECEIPT_FAULT_NORMAL_TOLERANCE, z: 0 }), true);
    assert.equal(offReceiptFaultUnit({ x: 0, y: 0, z: 0 }), true);
  });
});

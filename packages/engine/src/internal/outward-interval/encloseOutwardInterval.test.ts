import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { encloseOutwardInterval } from "./encloseOutwardInterval";

describe("encloseOutwardInterval", () => {
  test("returns ordered ends", () => {
    assert.deepEqual(encloseOutwardInterval(-1, 2), [-1, 2]);
    assert.deepEqual(encloseOutwardInterval(3, 3), [3, 3]);
  });

  test("refuses reversed ends", () => {
    assert.throws(() => encloseOutwardInterval(2, 1), /^Error: ordered enclosure is not representable$/);
  });
});

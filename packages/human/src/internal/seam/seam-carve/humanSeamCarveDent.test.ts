import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamCarveDent } from "./humanSeamCarveDent";

describe("humanSeamCarveDent", () => {
  test("lowers the base by a subtractive depth", () => {
    assert.equal(humanSeamCarveDent(10, -2.5), 7.5);
    assert.equal(humanSeamCarveDent(10, 0), 10);
  });

  test("refuses a positive depth", () => {
    assert.throws(() => humanSeamCarveDent(10, 1e-12), /subtractive piece has a depth/);
  });
});

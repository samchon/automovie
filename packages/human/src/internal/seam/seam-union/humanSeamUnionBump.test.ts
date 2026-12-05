import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamUnionBump } from "./humanSeamUnionBump";

describe("humanSeamUnionBump", () => {
  test("raises the base by an additive height", () => {
    assert.equal(humanSeamUnionBump(10, 2.5), 12.5);
    assert.equal(humanSeamUnionBump(10, 0), 10);
  });

  test("refuses a negative height", () => {
    assert.throws(() => humanSeamUnionBump(10, -1e-12), /additive piece has a height/);
  });
});

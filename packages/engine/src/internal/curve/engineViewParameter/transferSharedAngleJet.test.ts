import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { transferSharedAngleJet } from "./transferSharedAngleJet";

describe("transferSharedAngleJet", () => {
  test("cancels the shared root: dy/dx = sqrt(reach / other)", () => {
    // Source [0, 4], target [0, 9] at s = 0: common 0, other 4, reach 9.
    assert.deepEqual(transferSharedAngleJet(0, 4, 9, 5), [1.5, 0]);
  });

  test("adds the second-order term (shift / other / 2) sqrt(common / other)", () => {
    // common 1, other 4, reach 9, shift 5: [3/2, (5/8) (1/2)].
    assert.deepEqual(transferSharedAngleJet(1, 4, 9, 5), [1.5, 0.3125]);
  });

  test("is absent at the source's other end or outside either span", () => {
    assert.equal(transferSharedAngleJet(1, 0, 9, 5), null);
    assert.equal(transferSharedAngleJet(-1, 4, 9, 5), null);
    assert.equal(transferSharedAngleJet(1, 4, -1, 5), null);
  });

  test("is absent where the root ratio overflows", () => {
    assert.equal(
      transferSharedAngleJet(1, Number.MIN_VALUE, Number.MAX_VALUE, 1),
      null,
    );
  });
});

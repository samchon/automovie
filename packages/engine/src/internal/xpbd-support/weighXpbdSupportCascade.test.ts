import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { weighXpbdSupportCascade } from "./weighXpbdSupportCascade";
import { xpbdSupportRegularization } from "./xpbdSupportRegularization";

describe("weighXpbdSupportCascade", () => {
  test("weighs the current level fully and the rest by the regularization", () => {
    const r = xpbdSupportRegularization;
    assert.deepEqual(weighXpbdSupportCascade(5, 1, 3), [r, 1, 1, r, r]);
  });

  test("weighs every row by the regularization for an empty level", () => {
    const r = xpbdSupportRegularization;
    assert.deepEqual(weighXpbdSupportCascade(2, 1, 1), [r, r]);
  });
});

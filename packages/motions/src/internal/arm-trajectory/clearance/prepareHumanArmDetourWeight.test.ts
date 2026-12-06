import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmDetourWeight } from "./prepareHumanArmDetourWeight";

describe("prepareHumanArmDetourWeight", () => {
  test("is zero at and beyond the span's ends and one at its peak", () => {
    const weight = prepareHumanArmDetourWeight(0.25);
    assert.deepStrictEqual([-0.5, 0, 0.25, 1, 1.5].map(weight), [0, 0, 1, 0, 0]);
  });

  test("rises and falls by smoothstep 3u^2 - 2u^3 on each side of the peak", () => {
    const weight = prepareHumanArmDetourWeight(0.25);
    // u = 0.125 / 0.25 = 0.5 before the peak; u = 0.25 / 0.75 = 1/3 after it.
    assert.equal(weight(0.125), 0.5);
    const u: number = 0.25 / 0.75;
    assert.equal(weight(0.75), u * u * (3 - 2 * u));
  });
});

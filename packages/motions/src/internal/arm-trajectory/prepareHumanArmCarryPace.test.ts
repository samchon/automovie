import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmCarryPace } from "./prepareHumanArmCarryPace";

describe("prepareHumanArmCarryPace", () => {
  test("declares no bound where no carry declares one", () => {
    assert.equal(prepareHumanArmCarryPace([{}, {}]), undefined);
    assert.equal(prepareHumanArmCarryPace([]), undefined);
  });

  test("bounds the speed at each instant by the fastest any carry declares", () => {
    const pace = prepareHumanArmCarryPace([
      { pace: (t: number): number => 1 + t },
      {},
      { pace: (t: number): number => 3 - t },
    ])!;
    for (const [t, expected] of [
      [0, 3],
      [1, 2],
      [2, 3],
    ] as const)
      assert.equal(pace(t), expected);
  });
});

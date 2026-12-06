import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanArmContactConfigurations } from "./HumanArmContactConfigurations";

describe("arm contact configurations", () => {
  it("advances the last arm's alternatives before the first arm's alternatives", () => {
    const configurations = [...HumanArmContactConfigurations([
      [[1, 2], [3, 4]],
      [[5, 6], [7, 8], [9, 10]],
    ])];
    assert.deepEqual(configurations, [
      [[1, 2], [5, 6]],
      [[1, 2], [7, 8]],
      [[1, 2], [9, 10]],
      [[3, 4], [5, 6]],
      [[3, 4], [7, 8]],
      [[3, 4], [9, 10]],
    ]);
  });

  it("yields no complete configuration when an arm has no alternatives", () => {
    assert.deepEqual(
      [...HumanArmContactConfigurations([[[1, 2]], []])],
      [],
    );
  });
});

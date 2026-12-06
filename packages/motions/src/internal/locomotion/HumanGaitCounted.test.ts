import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanGaitCounted } from "./HumanGaitCounted";

describe("HumanGaitCounted", () => {
  test("puts the way over the count less half a step in the middle of the count's steps", () => {
    // Four steps over 3.5 m: the longest steps that give four lie between
    // 3.5 / 4 and 3.5 / 3 m, and 1 m sits halfway between their step counts.
    assert.equal(HumanGaitCounted(3.5, 4), 1);
    const step: number = HumanGaitCounted(3.5, 4);
    assert.ok(3.5 / step > 3 && 3.5 / step < 4);
  });

  test("scales with the way at a fixed count", () => {
    assert.equal(HumanGaitCounted(7, 4), 2 * HumanGaitCounted(3.5, 4));
  });
});

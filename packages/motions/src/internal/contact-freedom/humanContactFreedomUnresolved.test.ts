import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanContactFreedomUnresolved } from "./humanContactFreedomUnresolved";

describe("humanContactFreedomUnresolved", () => {
  test("names the unresolved path freedom and how to resolve it", () => {
    const error = humanContactFreedomUnresolved();
    assert.ok(error instanceof Error);
    assert.match(error.message, /unresolved path freedom reached the planner/);
    assert.match(error.message, /motionHumanContactFreedom/);
    assert.notEqual(humanContactFreedomUnresolved(), error);
  });
});

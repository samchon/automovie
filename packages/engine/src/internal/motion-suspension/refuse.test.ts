import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuse } from "./refuse";

describe("refuse", () => {
  test("names a non-positive frequency before a negative damping ratio", () => {
    assert.equal(refuse("pitch", { frequency: 0, damping: -1 }), "the pitch frequency 0 Hz is not positive");
    assert.equal(refuse("roll", { frequency: 1, damping: -0.5 }), "the roll damping ratio -0.5 is negative");
  });

  test("accepts an undamped spring with a positive frequency", () => {
    assert.equal(refuse("heave", { frequency: 1.5, damping: 0 }), null);
  });
});

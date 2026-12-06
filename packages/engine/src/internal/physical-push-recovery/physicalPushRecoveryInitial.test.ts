import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalPushRecoveryInitial } from "./physicalPushRecoveryInitial";

describe("physicalPushRecoveryInitial", () => {
  test("starts upright, unsafe-filtered and not recovering", () => {
    assert.deepEqual(physicalPushRecoveryInitial(), {
      recovering: false,
      fall: false,
      safe: { value: false, count: 0 },
      large: false,
    });
  });

  test("gives each call its own state", () => {
    assert.notEqual(physicalPushRecoveryInitial().safe, physicalPushRecoveryInitial().safe);
  });
});

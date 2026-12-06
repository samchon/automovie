import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";
import { physicalPushRecoveryReset } from "./physicalPushRecoveryReset";

describe("physicalPushRecoveryReset", () => {
  test("clears recovery and fall in a new state and keeps the rest", () => {
    const state = { recovering: true, fall: true, other: 1 } as unknown as AutoMovieEnginePhysicalPushRecovery.IState;
    const next = physicalPushRecoveryReset(state);
    assert.notEqual(next, state);
    assert.deepEqual(next, { recovering: false, fall: false, other: 1 });
    assert.equal(state.recovering, true);
  });
});

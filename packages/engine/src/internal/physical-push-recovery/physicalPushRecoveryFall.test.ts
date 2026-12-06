import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";
import { physicalPushRecoveryFall } from "./physicalPushRecoveryFall";

describe("physicalPushRecoveryFall", () => {
  test("marks a fall in a new state and keeps the rest", () => {
    const state = { recovering: true, fall: false, other: 1 } as unknown as AutoMovieEnginePhysicalPushRecovery.IState;
    const next = physicalPushRecoveryFall(state);
    assert.notEqual(next, state);
    assert.deepEqual(next, { recovering: true, fall: true, other: 1 });
    assert.equal(state.fall, false);
  });
});

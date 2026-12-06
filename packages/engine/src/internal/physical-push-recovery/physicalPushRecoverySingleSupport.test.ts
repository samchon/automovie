import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalPushRecovery } from "../../physics/AutoMovieEnginePhysicalPushRecovery";
import { PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD } from "./PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD";
import { physicalPushRecoveryInitial } from "./physicalPushRecoveryInitial";
import { physicalPushRecoverySingleSupport } from "./physicalPushRecoverySingleSupport";

describe("physicalPushRecoverySingleSupport", () => {
  const input = (error: number): AutoMovieEnginePhysicalPushRecovery.ISingleSupportInput =>
    ({
      state: { ...physicalPushRecoveryInitial(), recovering: true },
      desired: { x: 0.1, y: 0 },
      capture: { x: 0.1, y: error },
    }) as unknown as AutoMovieEnginePhysicalPushRecovery.ISingleSupportInput;

  test("flags a capture-point error past the threshold", () => {
    const state = physicalPushRecoverySingleSupport(input(PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD * 2));
    assert.equal(state.large, true);
    assert.equal(state.recovering, true);
  });

  test("clears the flag for an error within the threshold", () => {
    assert.equal(physicalPushRecoverySingleSupport(input(PHYSICAL_PUSH_RECOVERY_ICP_ERROR_THRESHOLD / 2)).large, false);
  });
});

import { defineConfig, mergeConfig } from "vitest/config";

import base from "../config/vitest.config";

/** Full-scene take and check suites run through `vitest.cases.config.ts`. */
export const SCENE_SIMULATIONS: readonly string[] = [
  "src/checks/checkCrutchRecovery.test.ts",
  "src/checks/checkHumanMotion.test.ts",
  "src/checks/checkKitchenStir.test.ts",
  "src/checks/checkLiftsAndCarries.test.ts",
  "src/checks/checkParkourCourse.test.ts",
  "src/checks/checkParkourVault.test.ts",
  "src/checks/checkPartnerContacts.test.ts",
  "src/checks/checkPropGrips.test.ts",
  "src/checks/checkPushUpRecovery.test.ts",
  "src/checks/checkReadOrder.test.ts",
  "src/checks/checkWardrobeFootwear.test.ts",
  "src/checks/meetingHandshake.test.ts",
  "src/checks/meetingPhone.test.ts",
  "src/checks/prepareContactTrack.test.ts",
  "src/checks/sceneChecks.test.ts",
  "src/playground/package/playgroundTrousers.test.ts",
  "src/playground/package/playgroundVehicleTrajectory.test.ts",
  "src/scenes/data/SCENE_BREAKAWAY.test.ts",
  "src/scenes/data/SCENES_ENTITY.test.ts",
  "src/takes/package/TakeCompute.test.ts",
  "src/takes/package/TakeComputeAttachments.test.ts",
  "src/takes/package/TakeComputeRates.test.ts",
  "src/takes/package/ballPickupTakes.test.ts",
  "src/takes/package/carryPickupTakes.test.ts",
  "src/takes/package/householdPickupTakes.test.ts",
  "src/takes/package/movingPartner.test.ts",
  "src/takes/package/pickupCustody.test.ts",
  "src/takes/package/pinchChopsticksTravel.test.ts",
  "src/takes/package/scoreTakes.test.ts",
  "src/takes/package/snapshotTakes.test.ts",
  "src/takes/package/stir.test.ts",
  "src/takes/package/toolPickupTakes.test.ts",
  "src/takes/package/tumble.test.ts",
  "src/takes/package/tumbleTakes.test.ts",
];

export default mergeConfig(
  base,
  defineConfig({
    test: {
      exclude: [...SCENE_SIMULATIONS],
    },
  }),
);

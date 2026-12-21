import { defineConfig, mergeConfig } from "vitest/config";

import base from "../../config/vitest.config";

/** Prepared-skin, archive and digest suites the E2E host job runs. */
export const E2E_SUITES: readonly string[] = [
  "src/executable/capture/nativeCapture.test.ts",
  "src/internal/skin-rig/prepareHumanSkin.test.ts",
  "src/internal/skin-rig/archive/encodeHumanSkin.test.ts",
  "src/internal/skin-rig/archive/digestHumanSkin.test.ts",
  "src/internal/skin-rig/archive/digestHumanSkinSpec.test.ts",
];

export default mergeConfig(
  base,
  defineConfig({
    test: {
      exclude: [...E2E_SUITES],
    },
  }),
);

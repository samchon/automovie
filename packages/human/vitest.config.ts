import { defineConfig, mergeConfig } from "vitest/config";

import base from "../../config/vitest.config";

export default mergeConfig(
  base,
  defineConfig({
    test: {
      setupFiles: ["./src/internal/test/skin-rig/setupHumanTestSharedStore.ts"],
    },
  }),
);

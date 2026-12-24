import { defineConfig, mergeConfig } from "vitest/config";

import base from "../config/vitest.config";

// A full-scene take or check suite is named `*.cases.test.ts` and runs through
// `vitest.cases.config.ts`.
export default mergeConfig(
  base,
  defineConfig({
    test: {
      exclude: ["src/**/*.cases.test.ts"],
    },
  }),
);

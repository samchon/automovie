import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";

import { bundledTests } from "./bundledTests";

/** Build the Vitest configuration for the package at `root`. */
export function createVitestConfig(
  root: string = process.cwd(),
): ViteUserConfig {
  return {
    root,
    plugins: [bundledTests()],
    esbuild: {
      jsx: "automatic",
    },
    test: {
      environment: "node",
      pool: "forks",
      fileParallelism: false,
      isolate: false,
      globalSetup: [path.join(__dirname, "setupBundle.ts")],
      // This cache keys a test file by its own text, so it would answer with an
      // earlier run's bundle after a source the test reaches has changed.
      fsModuleCache: false,
      include: ["src/**/*.test.{ts,tsx}"],
      exclude: ["**/node_modules/**", "**/lib/**"],
      testTimeout: 120_000,
    },
  };
}

import * as path from "node:path";

import type { IRolldownConfig } from "./IRolldownConfig";

export type { IRolldownConfig };

/** Bundle the package's sole public entry after ttsc emits its declarations. */
export function createRolldownConfig(): IRolldownConfig {
  return {
    input: { index: "./src/index.ts" },
    external: (id: string): boolean => !id.startsWith(".") && !path.isAbsolute(id),
    output: {
      dir: "./lib",
      format: "esm",
      sourcemap: true,
      entryFileNames: "[name].mjs",
      chunkFileNames: "[name]-[hash].mjs",
    },
  };
}

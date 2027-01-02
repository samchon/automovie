import * as path from "node:path";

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

export interface IRolldownConfig {
  readonly input: Readonly<Record<string, string>>;
  readonly external: (id: string) => boolean;
  readonly output: IRolldownOutput;
}

interface IRolldownOutput {
  readonly dir: string;
  readonly format: "esm";
  readonly sourcemap: boolean;
  readonly entryFileNames: string;
  readonly chunkFileNames: string;
}

import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as path from "node:path";

import type { Esbuild } from "./Esbuild";

/** Load the esbuild that the tested package's Vitest transforms with. */
export function loadEsbuild(root: string): Esbuild & { stop(): Promise<void> } {
  function from(file: string): NodeJS.Require {
    return createRequire(fs.realpathSync(file));
  }
  const tested: NodeJS.Require = createRequire(path.join(root, "package.json"));
  const vitest: NodeJS.Require = from(tested.resolve("vitest/package.json"));
  return from(vitest.resolve("vite/package.json"))("esbuild");
}

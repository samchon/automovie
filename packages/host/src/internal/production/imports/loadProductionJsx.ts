import { realpathSync } from "node:fs";
import type { LoadFnOutput } from "node:module";
import * as path from "node:path";

import { loadProductionEsbuild } from "../../page/loadProductionEsbuild";
import { isProductionCheckPathWithin } from "./isProductionCheckPathWithin";

/**
 * Compile a production's `.tsx` or `.jsx` source for Node, which strips types
 * but has no JSX transform. Returns undefined for any other file.
 *
 * The production's own esbuild compiles it, the compiler its pages use, and
 * takes the JSX options from the nearest `tsconfig.json`. A production without
 * esbuild and Vite is refused by name.
 */
export function loadProductionJsx(
  root: string,
  file: string,
): LoadFnOutput | undefined {
  if (!/\.[jt]sx$/u.test(file)) return undefined;
  const directory: string = realpathSync.native(root);
  const physical: string = realpathSync.native(file);
  if (
    !isProductionCheckPathWithin(directory, physical) ||
    path.relative(directory, physical).split(path.sep).includes("node_modules")
  )
    return undefined;
  const { outputFiles } = loadProductionEsbuild(directory).buildSync({
    entryPoints: [physical],
    bundle: false,
    write: false,
    format: "esm",
    sourcemap: "inline",
    logLevel: "silent",
  });
  return {
    format: "module",
    source: outputFiles[0]!.text,
    shortCircuit: true,
  };
}

import * as fs from "node:fs";

import type { Esbuild } from "./Esbuild";
import { replacesModules } from "./replacesModules.ts";

/**
 * Whether a test file must be loaded by Vitest itself instead of from a bundle.
 *
 * A file that does not compile is bundled, where its errors are reported.
 */
export async function isLoaderBound(
  esbuild: Esbuild,
  file: string,
): Promise<boolean> {
  const text: string = await fs.promises.readFile(file, "utf8");
  // Every name of the object is spelled once where it is imported.
  if (!/\bvi(?:test)?\b(?!["'])/u.test(text) && !/\*\s*as\b/u.test(text))
    return false;
  let code: string;
  try {
    ({ code } = await esbuild.transform(text, {
      loader: file.endsWith("x") ? "tsx" : "ts",
      jsx: "automatic",
      sourcefile: file,
    }));
  } catch {
    return false;
  }
  return replacesModules(code);
}

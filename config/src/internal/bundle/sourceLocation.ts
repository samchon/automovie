import * as fs from "node:fs";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

import type { Esbuild } from "./Esbuild";

/**
 * Write a source's own location into it.
 *
 * A source that finds files beside itself, or requires them, runs from a bundle
 * in another folder. It receives constants of its own path and a `require` of
 * its own. esbuild replaces only free names, so a string or a parameter
 * spelled like one keeps its text.
 *
 * @param esbuild The esbuild module.
 * @param file The source's absolute path.
 * @returns The source as JavaScript.
 */
export async function sourceLocation(
  esbuild: Esbuild,
  file: string,
): Promise<string> {
  const url: string = JSON.stringify(pathToFileURL(file).href);
  const dirname: string = JSON.stringify(path.dirname(file));
  const filename: string = JSON.stringify(file);
  const { code }: { code: string } = await esbuild.transform(
    await fs.promises.readFile(file, "utf8"),
    {
      loader: file.endsWith("x") ? "tsx" : "ts",
      jsx: "automatic",
      sourcefile: file,
      sourcemap: "inline",
      sourcesContent: false,
      define: {
        __dirname: dirname,
        __filename: filename,
        "import.meta.dirname": dirname,
        "import.meta.filename": filename,
        "import.meta.url": url,
      },
    },
  );
  if (!/\brequire\b/u.test(code)) return code;
  return `import { createRequire as __automovieCreateRequire } from "node:module";const require = /* @__PURE__ */ __automovieCreateRequire(${url});${code}`;
}

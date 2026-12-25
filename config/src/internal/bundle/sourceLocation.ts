import * as fs from "node:fs";
import { pathToFileURL } from "node:url";

import type { ILocationMarker } from "./ILocationMarker";
import type { ISourceTransformer } from "./ISourceTransformer";
import { defineLocations } from "./defineLocations.ts";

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
  esbuild: ISourceTransformer,
  file: string,
): Promise<string> {
  const url: string = JSON.stringify(pathToFileURL(file).href);
  const { code }: { code: string } = await esbuild.transform(
    await fs.promises.readFile(file, "utf8"),
    {
      loader: file.endsWith("x") ? "tsx" : "ts",
      jsx: "automatic",
      sourcefile: file,
      sourcemap: "inline",
      sourcesContent: false,
      define: {
        ...defineLocations(({ value }: ILocationMarker): string =>
          JSON.stringify(value(file)),
        ),
        require: REQUIRE_MARKER,
      },
    },
  );
  if (!code.includes(REQUIRE_MARKER)) return code;
  return `import { createRequire as __automovieCreateRequire } from "node:module";const ${REQUIRE_MARKER} = /* @__PURE__ */ __automovieCreateRequire(${url});${code}`;
}

const REQUIRE_MARKER: string = "__automovieRequire";

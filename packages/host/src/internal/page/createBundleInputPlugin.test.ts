import type { PluginBuild } from "esbuild";
import assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "vitest";

import { createBundleInputPlugin } from "./createBundleInputPlugin";

test("tells the files of a bundle by their full paths, and none of a scan, a failure or a made-up module", () => {
  const root: string = path.resolve("production");
  const told: string[][] = [];
  const ends: ((result: object) => void)[] = [];
  void createBundleInputPlugin((files) => told.push([...files])).setup({
    initialOptions: { absWorkingDir: root },
    onEnd: (end: (result: object) => void) => ends.push(end),
  } as unknown as PluginBuild);
  // esbuild names an input from its working folder, and a module of a plugin by its namespace.
  const metafile = { inputs: { "src/entry.ts": {}, "../shared/part.ts": {}, "browser-external:made-up": {} } };
  for (const result of [{ errors: [] }, { errors: [{ text: "broken" }], metafile }, { errors: [], metafile }])
    for (const end of ends) end(result);
  assert.deepEqual(told, [[path.join(root, "src", "entry.ts"), path.join(root, "..", "shared", "part.ts")]]);
});

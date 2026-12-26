import { build } from "esbuild";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { createBundleInputPlugin } from "./createBundleInputPlugin";

test("tells the files of a bundle by their full paths, and none of a scan or a made-up module", async () => {
  const root: string = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-inputs-")),
  );
  try {
    const [entry, part] = ["entry.ts", "part.ts"].map((name) => path.join(root, name)) as [string, string];
    fs.writeFileSync(entry, 'import "./part";\nimport "made-up";\n');
    fs.writeFileSync(part, "console.log(1);\n");
    const told: string[][] = [];
    for (const metafile of [false, true])
      await build({
        absWorkingDir: root,
        entryPoints: [entry],
        bundle: true,
        write: false,
        metafile,
        plugins: [
          createBundleInputPlugin((files) => told.push([...files].sort())),
          {
            name: "made-up",
            setup({ onResolve, onLoad }): void {
              onResolve({ filter: /^made-up$/ }, ({ path }) => ({ path, namespace: "browser-external" }));
              onLoad({ filter: /.*/, namespace: "browser-external" }, () => ({ contents: "console.log(2)" }));
            },
          },
        ],
      });
    assert.deepEqual(told, [[entry, part]]);
  } finally {
    fs.rmSync(root, { recursive: true });
  }
});

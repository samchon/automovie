import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { LOCATION_MARKERS } from "./LOCATION_MARKERS.ts";
import { bundleTests } from "./bundleTests.ts";
import { loadEsbuild } from "./loadEsbuild.ts";
import { sourceLocation } from "./sourceLocation.ts";

test("a bundled source reads its own location by every name it may use", async (): Promise<void> => {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "location-")));
  try {
    const file: string = path.join(root, "where.ts");
    fs.writeFileSync(file, Object.keys(LOCATION_MARKERS)
      .map((name: string, index: number): string => `export const read${index}: string = ${name};`)
      .join("\n"));
    const code: string = await sourceLocation(loadEsbuild(process.cwd()), file);
    for (const [name, { value }] of Object.entries(LOCATION_MARKERS))
      assert.ok(code.includes(JSON.stringify(value(file))), name);
    const outdir: string = path.join(root, "out");
    const bundled: Map<string, string> = await bundleTests(process.cwd(), [file], outdir);
    const text: string = fs.readFileSync(bundled.get(file)!, "utf8");
    for (const { marker, value } of Object.values(LOCATION_MARKERS)) {
      assert.ok(!text.includes(marker), `${marker} is left in the bundle`);
      assert.ok(text.includes(JSON.stringify(value(file))), marker);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

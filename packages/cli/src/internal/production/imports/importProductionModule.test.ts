import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { importProductionModule } from "./importProductionModule";

describe("importProductionModule", () => {
  test("imports an absolute entry whose path holds URL-reserved characters, with its production-local imports", async () => {
    await withProduction(async (root: string): Promise<void> => {
      // "#" would end a URL path and "%41" would decode to "A" if the path
      // were not converted to a file URL.
      const directory: string = path.join(root, "take #1 %41");
      fs.mkdirSync(directory);
      const entry: string = path.join(directory, "entry.mjs");
      fs.writeFileSync(entry, 'export { value } from "./value";\n');
      fs.writeFileSync(path.join(directory, "value.ts"), "export const value: number = 9;\n");
      const loaded: { value: number } = await importProductionModule<{ value: number }>(root, entry);
      assert.equal(loaded.value, 9);
    });
  });

  test("resolves an admitted specifier of the entry to its admitted path", async () => {
    await withProduction(async (root: string): Promise<void> => {
      const entry: string = path.join(root, "admitted.mjs");
      const target: string = path.join(root, "target.mjs");
      fs.writeFileSync(entry, 'export { value } from "automovie-admitted-entry-peer";\n');
      fs.writeFileSync(target, "export const value = 5;\n");
      const loaded: { value: number } = await importProductionModule<{ value: number }>(
        root,
        entry,
        new Map([[entry, new Map([["automovie-admitted-entry-peer", target]])]]),
      );
      assert.equal(loaded.value, 5);
    });
  });
});

async function withProduction(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "automovie-import-")));
  try {
    await run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

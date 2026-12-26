import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { keepBundledScript } from "./keepBundledScript";

describe("A bundled script of an earlier process", (): void => {
  test.each<readonly [change: string, edit: (root: string) => void, isTaken: boolean]>([
    ["nothing", (): void => {}, true],
    ["a file that it was made from", (root): void => fs.writeFileSync(path.join(root, "source.ts"), "export const x = 22;\n"), false],
    ["a file that was absent", (root): void => fs.writeFileSync(path.join(root, "source.stages.ts"), ""), false],
    ["a new file that may be found first", (root): void => fs.writeFileSync(path.join(root, "source.mts"), ""), false],
    ["the settings of a folder above", (root): void => fs.writeFileSync(path.join(root, "../tsconfig.json"), "{}"), false],
    ["the kept file, which is torn", (root): void => fs.writeFileSync(path.join(root, "../kept.json"), "{\"script\":"), false],
  ])("answers again only where all stands as it was, after an edit of %s", async (_change, edit, isTaken): Promise<void> => {
    const above: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-script-"));
    const root: string = path.join(above, "source");
    let built: number = 0;
    const take = (fresh: boolean): Promise<string> => keepBundledScript(path.join(above, "kept.json"), fresh, async (tell) => {
      tell([path.join(root, "source.ts"), path.join(root, "source.stages.ts")]);
      return `script ${++built}`;
    });
    // A file has to be older than the bundling by more than a file system rounds its times.
    const now: number = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
    try {
      fs.mkdirSync(root);
      fs.writeFileSync(path.join(root, "source.ts"), "export const x = 1;\n");
      assert.equal(await take(false), "script 1");
      edit(root);
      assert.equal(await take(false), isTaken ? "script 1" : "script 2");
      if (isTaken) assert.equal(await take(true), "script 2");
    } finally {
      clock.mockRestore();
      fs.rmSync(above, { recursive: true, force: true });
    }
  });

  test("stays with its run where a file may be newer than it", async (): Promise<void> => {
    const above: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-script-"));
    const source: string = path.join(above, "source.ts");
    try {
      fs.writeFileSync(source, "export const x = 1;\n");
      const kept: string = path.join(above, "cache/kept.json");
      await keepBundledScript(kept, false, async (tell) => {
        tell([source]);
        return "script";
      });
      assert.equal(fs.existsSync(kept), false);
    } finally {
      fs.rmSync(above, { recursive: true, force: true });
    }
  });
});

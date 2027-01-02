import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { hashText } from "../file/hashText";
import { bundleState } from "./bundleState";
import { keepBundledRecord } from "./keepBundledRecord";
import { keepBundledScript } from "./keepBundledScript";
import { readFileState } from "./readFileState";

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
      const record = await keepBundledRecord(kept, false, async (tell) => {
        tell([source]);
        const script = fs.readFileSync(source, "utf8");
        fs.writeFileSync(source, "export const x = 2;\n");
        return script;
      });
      assert.equal(record.script, "export const x = 1;\n");
      assert.deepEqual(record.files, [source]);
      assert.equal(record.verify(), false);
      assert.equal(fs.existsSync(kept), false);
    } finally {
      fs.rmSync(above, { recursive: true, force: true });
    }
  });

  test("detects a same-size edit even when the stat observations are identical", async (): Promise<void> => {
    const above: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-script-"));
    const source: string = path.join(above, "source.ts");
    const kept: string = path.join(above, "kept.json");
    let built: number = 0;
    const take = (fresh: boolean): Promise<string> => keepBundledScript(kept, fresh, async (tell) => {
      tell([source]);
      return `script ${++built}`;
    }, () => undefined);
    const now: number = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
    try {
      fs.writeFileSync(source, "export const x = 1;\n");
      const before = readFileState(source);
      assert.equal(typeof before, "string");
      const oldDigest: string = createHash("sha256").update("export const x = 1;\n").digest("hex");
      fs.writeFileSync(source, "export const x = 2;\n");
      const { mtime } = fs.statSync(source);
      fs.utimesSync(source, mtime, mtime);
      const current = readFileState(source);
      assert.equal(typeof current, "string");
      const fabricated: string = current!.slice(0, current!.length - 64) + oldDigest;
      const states = { [source]: fabricated };
      const folders = bundleState.readBundleFolders([source]);
      const script: string = "script old";
      const identity: string = hashText(script);
      fs.writeFileSync(kept, JSON.stringify({
        version: 1,
        script,
        identity,
        states,
        folders,
        seal: bundleState.bundleSeal(kept, script, identity, states, folders),
      }));
      assert.equal(await take(false), "script 1");
      assert.equal(built, 1);
    } finally {
      clock.mockRestore();
      fs.rmSync(above, { recursive: true, force: true });
    }
  });

  test("concurrent writers leave one complete readable record", async (): Promise<void> => {
    const above: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-script-"));
    const sourceFolder: string = path.join(above, "source");
    fs.mkdirSync(sourceFolder);
    const source: string = path.join(sourceFolder, "source.ts");
    const kept: string = path.join(above, "kept.json");
    const now: number = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
    try {
      fs.writeFileSync(source, "export const x = 1;\n");
      const scripts: string[] = await Promise.all([1, 2].map((index: number) =>
        keepBundledScript(kept, true, async (tell) => {
          tell([source]);
          return `script ${index}`;
        }, () => undefined),
      ));
      assert.deepEqual(scripts.sort(), ["script 1", "script 2"]);
      const record = JSON.parse(fs.readFileSync(kept, "utf8")) as Record<string, unknown>;
      assert.equal(record.version, 1);
      assert.equal(typeof record.script, "string");
      const read: string = await keepBundledScript(kept, false, async (): Promise<never> =>
        assert.fail("a complete record was built again"), () => undefined);
      assert.ok(["script 1", "script 2"].includes(read));
    } finally {
      clock.mockRestore();
      fs.rmSync(above, { recursive: true, force: true });
    }
  });

  test("invalidates a linked source when its target changes or the link is retargeted", async (): Promise<void> => {
    const above: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-script-"));
    const first: string = path.join(above, "first");
    const second: string = path.join(above, "second");
    const link: string = path.join(above, "linked");
    const kept: string = path.join(above, "kept.json");
    let built: number = 0;
    const take = (): Promise<string> => keepBundledScript(kept, false, async (tell) => {
      tell([path.join(link, "source.ts")]);
      return `script ${++built}`;
    }, () => undefined);
    const now: number = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
    try {
      fs.mkdirSync(first);
      fs.mkdirSync(second);
      fs.writeFileSync(path.join(first, "source.ts"), "export const x = 1;\n");
      fs.writeFileSync(path.join(second, "source.ts"), "export const x = 1;\n");
      fs.symlinkSync(first, link, "junction");
      assert.equal(await take(), "script 1");
      fs.writeFileSync(path.join(first, "source.ts"), "export const x = 2;\n");
      assert.equal(await take(), "script 2");
      fs.unlinkSync(link);
      fs.symlinkSync(second, link, "junction");
      assert.equal(await take(), "script 3");
    } finally {
      clock.mockRestore();
      fs.rmSync(above, { recursive: true, force: true });
    }
  });

  test.each([
    { damaged: false, builds: [1, 2, 2] },
    { damaged: true, builds: [1, 2, 3] },
  ])("a leftover staging file costs no rebuild across warm reads, edits and undo (damaged variant: $damaged)", async ({ damaged, builds }): Promise<void> => {
    const above = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-script-"));
    const source = path.join(above, "src", "source.ts");
    const kept = path.join(above, "kept.json");
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
    let built = 0;
    const take = (): Promise<string> => keepBundledScript(kept, false, async (tell) => {
      tell([source]);
      ++built;
      return fs.readFileSync(source, "utf8");
    });
    try {
      fs.mkdirSync(path.dirname(source));
      const first = createHash("sha256").update("1").digest("hex");
      const variant = `${kept}.${first}.json`;
      for (const [index, value] of ["1", "2", "1"].entries()) {
        if (index === 2 && damaged) {
          const record: Record<string, unknown> = JSON.parse(fs.readFileSync(variant, "utf8"));
          assert.equal(record.script, "1");
          fs.writeFileSync(variant, JSON.stringify({ ...record, seal: "broken" }));
        }
        const expected = builds[index];
        fs.writeFileSync(source, value);
        assert.equal(await take(), value);
        assert.equal(built, expected);
        fs.writeFileSync(`${kept}.staged-uuid`, "{broken");
        assert.equal(await take(), value);
        assert.equal(built, expected);
      }
    } finally {
      clock.mockRestore();
      fs.rmSync(above, { recursive: true, force: true });
    }
  });

  test("rebuilds an incomplete or tampered record and ignores a leftover staging file", async (): Promise<void> => {
    const above: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-script-"));
    const source: string = path.join(above, "source.ts");
    const kept: string = path.join(above, "kept.json");
    let built: number = 0;
    const reported: string[] = [];
    const take = (): Promise<string> => keepBundledScript(kept, false, async (tell) => {
      tell([source]);
      return `script ${++built}`;
    }, (line: string): void => { reported.push(line); });
    const now: number = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now + 60_000);
    try {
      fs.writeFileSync(source, "export const x = 1;\n");
      assert.equal(await take(), "script 1");
      const valid: Record<string, unknown> = JSON.parse(fs.readFileSync(kept, "utf8"));
      const malformed: unknown[] = [
        {},
        null,
        [],
        { ...valid, script: "tampered" },
        { ...valid, states: {} },
        { ...valid, states: null },
        { ...valid, folders: {} },
        { ...valid, version: 2 },
      ];
      for (const [index, value] of malformed.entries()) {
        fs.writeFileSync(kept, JSON.stringify(value));
        const before: number = built;
        assert.equal(await take(), `script ${before + 1}`);
        assert.equal(reported.length, index + 1);
      }
      fs.writeFileSync(`${kept}.staged-uuid`, "{broken");
      const current: string = await take();
      assert.equal(current, `script ${built}`);
      assert.equal(reported.length, malformed.length);
    } finally {
      clock.mockRestore();
      fs.rmSync(above, { recursive: true, force: true });
    }
  });
});

test("rejects intact records from another owner and preserves foreign variants", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bundle-owner-"));
  const src = path.join(root, "src");
  const file = path.join(src, "entry.ts");
  const first = path.join(root, "first.json");
  const other = path.join(root, "other.json");
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 60_000);
  const warnings: string[] = [];
  let builds = 0;
  const take = (owner: string, force = false) => keepBundledScript(owner, force, async (tell) => {
    tell([file]);
    return "program-" + ++builds;
  }, (line) => warnings.push(line));
  try {
    fs.mkdirSync(src);
    fs.writeFileSync(file, "export {};");
    assert.equal(await take(first), "program-1");
    fs.copyFileSync(first, other);
    assert.equal(await take(other), "program-2");
    assert.equal(await take(other), "program-2");
    assert.equal(warnings.length, 1);
    const foreign = [other + ".notes.json", other + "." + "0".repeat(64) + ".json"];
    for (const name of foreign) {
      fs.writeFileSync(name, "mine");
      fs.utimesSync(name, 1, 1);
    }
    for (let i = 0; i < 17; ++i) await take(other, true);
    for (const name of foreign) assert.equal(fs.readFileSync(name, "utf8"), "mine");
    assert.equal(fs.readdirSync(root).filter((name) =>
      name.startsWith("other.json.") && !foreign.includes(path.join(root, name))).length, 16);
  } finally {
    clock.mockRestore();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

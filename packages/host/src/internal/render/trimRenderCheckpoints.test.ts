import assert from "node:assert/strict";
import * as fs from "node:fs";
import fsPromises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { hashText } from "../file/hashText";
import type { IRenderCheckpointTrim } from "./IRenderCheckpointTrim";
import type { IStoredRenderCheckpoint } from "./IStoredRenderCheckpoint";
import { formerRenderCheckpoints } from "./formerRenderCheckpoints";
import { trimRenderCheckpoints } from "./trimRenderCheckpoints";

const DAY: number = 24 * 60 * 60_000;
const NOW: number = Date.UTC(2026, 0, 31);
const NO_LIMIT = { maximumBytes: null, maximumDays: null };
const NOTHING = { maximumBytes: 0, maximumDays: 0 };

describe("trimRenderCheckpoints", () => {
  test.each([8, 16])("Index checkpoint eviction and retain unaffected frames after edits (%i folders)", async (count) => {
    await withFolder(async (folder) => {
      const paths = Array.from({ length: count }, (_, i) =>
        keep(folder, i.toString(16), count - i, 1),
      );
      const lock = path.join(paths[1]!, ".render-checkpoint");
      fs.mkdirSync(lock);
      fs.writeFileSync(path.join(lock, `owner-${process.pid}-.render-abc123`), "");
      const order = fs.readdirSync(folder, { withFileTypes: true })
        .map(({ name }) => path.join(folder, name));
      const refused = path.join(paths[2]!, "frame-0.bin");
      const remove = fsPromises.rm;
      const drops = vi.spyOn(fsPromises, "rm").mockImplementation(async (file, options) => {
        if (file === refused) throw Object.assign(new Error("busy"), { code: "EBUSY" });
        await remove(file, options);
      });
      syncBuiltinESMExports();
      try {
        const maximumBytes = 115 * count / 2;
        const trim = await trimRenderCheckpoints(
          folder, paths[0]!, { maximumDays: null, maximumBytes }, NOW,
        );
        const expected = paths.slice(3, 3 + count / 2);
        assert.deepEqual(folders(trim.dropped), expected);
        const all = [...trim.dropped, ...trim.former];
        let probes = 0;
        const dropped = trim.dropped.map((entry) => entry);
        for (const [index, entry] of trim.dropped.entries())
          Object.defineProperty(dropped, index, { get() { ++probes; return entry; } });
        assert.deepEqual(formerRenderCheckpoints(all, paths[0]!, dropped), trim.former);
        assert.ok(probes <= expected.length);
        probes = 0;
        assert.deepEqual(all.filter((item) => !dropped.includes(item)), trim.former);
        assert.ok(probes > expected.length);
        assert.deepEqual(folders(trim.former), order.filter((file) =>
          file !== paths[0] && !expected.includes(file),
        ));
        assert.equal(trim.former.reduce((sum, entry) => sum + entry.bytes, 115), maximumBytes);
        assert.equal(drops.mock.calls.filter(([file]) =>
          path.basename(String(file)) === "frame-0.bin",
        ).length, expected.length + 1);
        for (const file of paths)
          assert.equal(fs.existsSync(path.join(file, "frame-0.bin")), !expected.includes(file));
      } finally {
        drops.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  test.each([8, 16])("drops every eligible checkpoint while keeping the active and open ones (%i folders)", async (count) => {
    await withFolder(async (folder) => {
      const paths = Array.from({ length: count }, (_, i) =>
        keep(folder, i.toString(16), 0, 2),
      );
      const lock = path.join(paths[1]!, ".render-checkpoint");
      fs.mkdirSync(lock);
      fs.writeFileSync(path.join(lock, `owner-${process.pid}-.render-abc123`), "");
      const trim = await trimRenderCheckpoints(folder, paths[0]!, NOTHING, NOW);
      assert.deepEqual(folders(trim.dropped).sort(), paths.slice(2).sort());
      assert.equal(trim.dropped.reduce((sum, entry) => sum + entry.bytes, 0), (count - 2) * 165);
      assert.deepEqual(folders(trim.former), [paths[1]!]);
      for (const [index, file] of paths.entries())
        assert.equal(
          fs.existsSync(path.join(file, "frame-0.bin")),
          index < 2,
          file,
        );
    });
  });

  test("without a limit it drops nothing and tells what the former inputs hold", async () => {
    await withFolder(async (folder: string): Promise<void> => {
      const current: string = keep(folder, "a", 0, 3);
      const former: string = keep(folder, "b", 400, 2);
      const trim: IRenderCheckpointTrim = await trimRenderCheckpoints(folder, current, NO_LIMIT, NOW);
      assert.deepEqual(trim.dropped, []);
      assert.deepEqual(folders(trim.former), [former]);
      // Two frames of 50 bytes and the manifest: its digest, 64 bytes, and "b".
      assert.equal(trim.former[0]!.bytes, 165);
    });
  });

  test("drops the oldest until the rest fits, and never the present render's", async () => {
    await withFolder(async (folder: string): Promise<void> => {
      const current: string = keep(folder, "a", 50, 1);
      const old: string = keep(folder, "b", 40, 1);
      fs.renameSync(path.join(old, "frame-0.bin"), path.join(old, "frame-0.damaged"));
      const middle: string = keep(folder, "c", 20, 1);
      const late: string = keep(folder, "d", 10, 1);
      // Each holds 115 bytes, so 345 leave room for three of the four.
      const trim: IRenderCheckpointTrim = await trimRenderCheckpoints(
        folder, current, { maximumBytes: 345, maximumDays: null }, NOW,
      );
      assert.deepEqual(folders(trim.dropped), [old]);
      assert.deepEqual(folders(trim.former).sort(), [middle, late].sort());
      assert.deepEqual(
        [current, old, middle, late].map((entry) => fs.existsSync(entry)),
        [true, false, true, true],
      );
      assert.deepEqual(
        folders((await trimRenderCheckpoints(folder, current, { maximumBytes: null, maximumDays: 15 }, NOW)).dropped),
        [middle],
      );
    });
  });

  test("keeps a checkpoint that another render has open", async () => {
    await withFolder(async (folder: string): Promise<void> => {
      const open: string = keep(folder, "a", 40, 1);
      const lock: string = path.join(open, ".render-checkpoint");
      fs.mkdirSync(lock);
      fs.writeFileSync(path.join(lock, `owner-${process.pid}-.render-abc123`), "");
      const trim: IRenderCheckpointTrim = await trimRenderCheckpoints(folder, path.join(folder, "none"), NOTHING, NOW);
      assert.deepEqual(trim.dropped, []);
      assert.deepEqual(fs.readdirSync(open).sort(), [".render-checkpoint", "frame-0.bin", "manifest.bin"]);
    });
  });

  test("removes no file of someone else", async () => {
    await withFolder(async (folder: string): Promise<void> => {
      const mixed: string = keep(folder, "a", 40, 1);
      fs.writeFileSync(path.join(mixed, "notes.txt"), "mine");
      // The name of a checkpoint without its manifest, and with a damaged one.
      const plain: string = path.join(folder, "b".repeat(16));
      fs.mkdirSync(plain);
      fs.writeFileSync(path.join(plain, "frame-0.bin"), "mine");
      const damaged: string = keep(folder, "c", 40, 1);
      fs.appendFileSync(path.join(damaged, "manifest.bin"), "x");
      fs.mkdirSync(path.join(folder, "references"));
      const trim: IRenderCheckpointTrim = await trimRenderCheckpoints(folder, path.join(folder, "none"), NOTHING, NOW);
      assert.deepEqual(folders(trim.dropped), [mixed]);
      assert.deepEqual(fs.readdirSync(mixed), ["notes.txt"]);
      assert.deepEqual(fs.readdirSync(plain), ["frame-0.bin"]);
      assert.deepEqual(fs.readdirSync(damaged).sort(), ["frame-0.bin", "manifest.bin"]);
      assert.equal(fs.existsSync(path.join(folder, "references")), true);
    });
  });

  test("owns and removes the manifest recovery record with its checkpoint", async () => {
    await withFolder(async (folder: string): Promise<void> => {
      const current: string = keep(folder, "a", 0, 1);
      const former: string = keep(folder, "b", 40, 1);
      fs.writeFileSync(path.join(former, "manifest.recovery"), "r".repeat(20));
      const listed: IRenderCheckpointTrim = await trimRenderCheckpoints(folder, current, NO_LIMIT, NOW);
      assert.equal(listed.former[0]!.bytes, 135);
      const dropped: IRenderCheckpointTrim = await trimRenderCheckpoints(
        folder, current, NOTHING, NOW,
      );
      assert.deepEqual(folders(dropped.dropped), [former]);
      assert.equal(fs.existsSync(former), false);
    });
  });

  test("stats each checkpoint manifest once", async () => {
    await withFolder(async (folder: string): Promise<void> => {
      const current: string = keep(folder, "a", 0, 2);
      const former: string = keep(folder, "b", 10, 3);
      const lstat = vi.spyOn(fsPromises, "lstat");
      syncBuiltinESMExports();
      try {
        const first: IRenderCheckpointTrim = await trimRenderCheckpoints(
          folder,
          current,
          NO_LIMIT,
          NOW,
        );
        const manifestCalls: number = lstat.mock.calls.filter(([target]): boolean =>
          path.basename(String(target)) === "manifest.bin",
        ).length;
        assert.equal(manifestCalls, 2);
        assert.equal(first.former[0]!.bytes, 215);
        // Control: adding one more frame increases bytes and lstat calls by one.
        lstat.mockClear();
        fs.writeFileSync(path.join(former, "frame-3.bin"), "x".repeat(50));
        const second: IRenderCheckpointTrim = await trimRenderCheckpoints(
          folder,
          current,
          NO_LIMIT,
          NOW,
        );
        assert.equal(second.former[0]!.bytes, 265);
        // 2 manifests + 2 frames in current + 4 frames in former = 8 lstat calls.
        assert.equal(lstat.mock.calls.length, 2 + 2 + 4);
      } finally {
        lstat.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });
});

/** Write a checkpoint with frames of 50 bytes, used this many days before NOW. */
function keep(directory: string, digit: string, days: number, frames: number): string {
  const folder: string = path.join(directory, digit.repeat(16));
  fs.mkdirSync(folder);
  for (let index: number = 0; index < frames; ++index)
    fs.writeFileSync(path.join(folder, `frame-${index}.bin`), "x".repeat(50));
  const manifest: string = path.join(folder, "manifest.bin");
  fs.writeFileSync(manifest, hashText(digit) + digit);
  const at: Date = new Date(NOW - days * DAY);
  fs.utimesSync(manifest, at, at);
  return folder;
}

function folders(entries: readonly IStoredRenderCheckpoint[]): string[] {
  return entries.map(({ folder }: IStoredRenderCheckpoint): string => folder);
}

async function withFolder(run: (folder: string) => Promise<void>): Promise<void> {
  const folder: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-checkpoints-"));
  try {
    await run(folder);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

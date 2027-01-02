import type { IAutoMovieCompilerStorage } from "@automovie/compiler";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import promises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import { describe, test, vi } from "vitest";

import { runCacheCommand } from "../cache/runCacheCommand";
import type { IStorageLimit } from "../production/IStorageLimit";
import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import type { IPageArchiveHolds } from "./IPageArchiveHolds";
import type { IPageArchiveTrim } from "./IPageArchiveTrim";
import type { IStoredPageArchive } from "./IStoredPageArchive";
import { createCompilerStorage } from "./createCompilerStorage";
import { createPageArchiveHolds } from "./createPageArchiveHolds";
import { readPageArchiveLimit } from "./readPageArchiveLimit";
import { trimCacheFolder } from "./trimCacheFolder";
import { withArchiveTicket } from "./withArchiveTicket";
import { trimPageArchives } from "./trimPageArchives";

const DAY: number = 24 * 60 * 60_000;
const NOW: number = Date.UTC(2026, 0, 31);
const UUID: string = "0b4e0f52-6f0e-4d5a-9c3b-1f2e3d4c5b6a";
/** A number above every process number of the supported systems. */
const DEAD: number = 2 ** 31 - 1;

describe("trimPageArchives", () => {
  test("Defer archive header reads and reuse compatible hold records during trimming", async () => {
    for (const count of [8, 16]) await withStore(async (store) => {
      const files = Array.from({ length: count }, (_, i) => store.skin(i.toString(16), i));
      const opens = vi.spyOn(promises, "open");
      syncBuiltinESMExports();
      try {
        const trim = await trimPageArchives(store.root, { maximumBytes: null, maximumDays: 30 }, NOW);
        assert.equal(trim.kept, files.reduce((sum, file) => sum + fs.statSync(file).size, 0));
        assert.equal(opens.mock.calls.length, 0);
        assert.deepEqual(names(await trimPageArchives(store.root, EMPTY, NOW)), files.reverse());
        assert.equal(opens.mock.calls.length, count);
      } finally {
        opens.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  test("reads each complete hold once and sees a line appended between removals", async () => {
    for (const count of [8, 16]) await withStore(async (store) => {
      const files = Array.from({ length: count }, (_, i) => store.skin(i.toString(16), count - i));
      const folder = path.join(store.cache, "archive-use");
      fs.mkdirSync(folder, { recursive: true });
      const record = path.join(folder, `${process.pid}-${UUID}`);
      const names = files.map((file) => JSON.stringify(path.relative(folder, file)));
      fs.writeFileSync(record, names.slice(2).join("\n") + "\n" + names[1]!.slice(0, 5));
      const remove = promises.rm;
      const opens = vi.spyOn(promises, "open");
      const drop = vi.spyOn(promises, "rm").mockImplementation(async (file, options) => {
        await remove(file, options);
        if (file === files[0]) fs.appendFileSync(record, names[1]!.slice(5) + "\n");
      });
      syncBuiltinESMExports();
      try {
        const trim = await trimPageArchives(store.root, EMPTY, NOW);
        assert.deepEqual(trim.dropped.map(({ file }) => file), [files[0]]);
        assert.deepEqual(trim.inUse.map(({ file }) => file), files.slice(1));
        assert.equal(opens.mock.calls.filter(([file]) => file === record).length, 2);
      } finally {
        opens.mockRestore();
        drop.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  test.each([8, 16])("forgets paths removed by truncating a parsed hold record (%i archives)", async (count) => {
    await withStore(async (store) => {
      const files = Array.from({ length: count }, (_, i) => store.skin(i.toString(16), count - i));
      const folder = path.join(store.cache, "archive-use");
      fs.mkdirSync(folder, { recursive: true });
      const record = path.join(folder, `${process.pid}-${UUID}`);
      const names = files.map((file) => JSON.stringify(path.relative(folder, file)));
      fs.writeFileSync(record, names[0] + "\n" + names[1] + "\n");
      const stat = promises.stat;
      let reads = 0;
      const spy = vi.spyOn(promises, "stat").mockImplementation((async (...args: Parameters<typeof stat>) => {
        if (String(args[0]) === record && ++reads === 2)
          fs.writeFileSync(record, names[0] + "\n");
        return stat(...args);
      }) as typeof stat);
      syncBuiltinESMExports();
      try {
        const trim = await trimPageArchives(store.root, EMPTY, NOW);
        assert.deepEqual(trim.inUse.map(({ file }) => file), [files[0]]);
        assert.deepEqual(trim.dropped.map(({ file }) => file), files.slice(1));
        assert.equal(fs.existsSync(files[0]!), true);
        assert.ok(files.slice(1).every((file) => !fs.existsSync(file)));
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  test("a busy ticket protects a trim candidate and a live hold takes over after release", async () => {
    await withStore(async (store) => {
      const file = store.skin("a", 9);
      const lock = file + ".lock";
      fs.mkdirSync(lock);
      fs.writeFileSync(path.join(lock, "owner-" + process.pid + "-.archive-test01"), "");
      const first = await trimPageArchives(store.root, EMPTY, NOW);
      assert.deepEqual(names(first), []);
      assert.deepEqual(first.inUse.map((entry) => entry.file), [file]);
      assert.equal(first.freed, 0);
      const holds = createPageArchiveHolds(store.root);
      const append = promises.appendFile;
      const writer = vi.spyOn(promises, "appendFile").mockImplementation(async (...args) => {
        assert.equal(fs.existsSync(lock), true);
        await append(...args);
      });
      syncBuiltinESMExports();
      try {
        fs.rmSync(lock, { recursive: true });
        await Promise.all([holds.hold(file), holds.hold(file)]);
        assert.equal(writer.mock.calls.length, 1);
        assert.deepEqual(names(await trimPageArchives(store.root, EMPTY)), []);
      } finally {
        writer.mockRestore();
        syncBuiltinESMExports();
        await holds.release();
      }
      const size = fs.statSync(file).size;
      const last = await trimPageArchives(store.root, EMPTY);
      assert.deepEqual(names(last), [file]);
      assert.equal(last.freed, size);
      assert.equal(last.kept, 0);
    });
  });

  test("preserves live compiler stages and foreign contents of abandoned folders", async () => {
    await withStore(async (store) => {
      for (const [name, child] of [
        [".render-" + process.pid + "xAbCd12", "object"], [".render-AbCd13", "notes"],
      ] as const) {
        const folder = path.join(store.cache, "compiler", name);
        fs.mkdirSync(folder, { recursive: true });
        fs.writeFileSync(path.join(folder, child), "owned");
        fs.utimesSync(folder, 1, 1);
        const trim = await trimPageArchives(store.root, EMPTY, NOW);
        assert.deepEqual([trim.leftovers, trim.freed], [0, 0]);
        assert.equal(fs.readFileSync(path.join(folder, child), "utf8"), "owned");
      }
    });
  });

  test("keeps a listed archive replaced by a foreign file of equal size and mtime", async () => {
    await withStore(async (store) => {
      const file = store.skin("a", 10);
      const original = fs.statSync(file);
      const bytes: Buffer = fs.readFileSync(file);
      const foreign: Buffer = Buffer.alloc(bytes.length, 9);
      const lstat = promises.lstat;
      let seen = 0;
      const spy = vi.spyOn(promises, "lstat").mockImplementation((async (...args: Parameters<typeof lstat>) => {
        if (String(args[0]) === file && ++seen === 2) {
          const replacement: string = file + ".foreign";
          fs.writeFileSync(replacement, foreign);
          fs.utimesSync(replacement, original.atime, original.mtime);
          fs.renameSync(replacement, file);
        }
        return lstat(...args);
      }) as typeof lstat);
      syncBuiltinESMExports();
      try {
        const trim = await trimPageArchives(store.root, EMPTY, NOW);
        assert.deepEqual(trim.dropped, []);
        assert.deepEqual(trim.inUse.map(({ file: kept }) => kept), [file]);
        assert.deepEqual(fs.readFileSync(file), foreign);
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
      }
    });
  });

  test("drops what is too old and then what was unused for longest", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      const old: string = store.skin("a", 40);
      const early: string = store.skin("b", 20);
      const cloth: string = store.archive("cloth", "c", 10);
      const late: string = store.skin("d", 1);
      const size: number = fs.statSync(late).size;
      assert.deepEqual(
        names(await trimPageArchives(store.root, { maximumBytes: null, maximumDays: 30 }, NOW)),
        [old],
      );
      assert.deepEqual(
        names(await trimPageArchives(store.root, { maximumBytes: size + fs.statSync(cloth).size, maximumDays: null }, NOW)),
        [early],
      );
      assert.deepEqual(
        names(await trimPageArchives(store.root, { maximumBytes: null, maximumDays: null }, NOW)),
        [],
      );
      assert.deepEqual([cloth, late].map((file) => fs.existsSync(file)), [true, true]);
    });
  });

  test("keeps an archive that a running server uses, and not one of a server that has ended", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      const used: string = store.skin("a", 40);
      const free: string = store.skin("b", 40);
      const holds: IPageArchiveHolds = createPageArchiveHolds(store.root);
      await holds.hold(used);
      const ended: string = path.join(store.cache, "archive-use", `${DEAD}-${UUID}`);
      fs.writeFileSync(ended, JSON.stringify(free) + "\n");
      // Another spelling of the same root finds the same record.
      const trim: IPageArchiveTrim = await trimPageArchives(
        path.relative(process.cwd(), store.root),
        EMPTY,
      );
      assert.deepEqual(names(trim), [free]);
      assert.deepEqual(trim.inUse.map(({ file }) => file), [used]);
      assert.equal(fs.existsSync(ended), false);
      const reader = createPageArchiveHolds(store.root);
      await reader.hold(used);
      await holds.release();
      const shared = await trimPageArchives(store.root, EMPTY);
      assert.deepEqual(names(shared), []);
      assert.deepEqual(shared.inUse.map(({ file }) => file), [used]);
      await reader.release();
      assert.deepEqual(names(await trimPageArchives(store.root, EMPTY)), [used]);
    });
  });

  test("protects archives newly appended into an existing hold record even when directory mtime does not change", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      const first: string = store.skin("a", 40);
      const second: string = store.skin("b", 40);
      const free: string = store.skin("c", 40);
      const holds: IPageArchiveHolds = createPageArchiveHolds(store.root);
      await holds.hold(first);
      const holdsDir: string = path.join(store.cache, "archive-use");
      const dirBefore: Date = fs.statSync(holdsDir).mtime;
      // Appending a second hold into the same live record file preserves both holds.
      await holds.hold(second);
      // Pin the parent directory mtime back to prove trim does not rely on directory mtime.
      fs.utimesSync(holdsDir, dirBefore, dirBefore);
      const trim: IPageArchiveTrim = await trimPageArchives(store.root, EMPTY);
      assert.deepEqual(names(trim), [free]);
      assert.equal(fs.existsSync(first), true);
      assert.equal(fs.existsSync(second), true);
      assert.equal(fs.existsSync(free), false);
      await holds.release();
    });
  });

  test("touches no file of another form, and removes what a stopped preparation left", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      const folder: string = path.dirname(store.skin("a", 40));
      const foreign: string[] = [
        path.join(folder, "notes.txt"),
        // The name of an archive with another content.
        path.join(folder, "b".repeat(64)),
        // Archives in folders where the store keeps none.
        path.join(store.cache, "archive", "skin", "v2", "c".repeat(64)),
        path.join(store.cache, "archive", "skin", "mine", "d".repeat(64)),
        // The program and the unfinished archive of a running preparation.
        path.join(folder, `prepare-${process.pid}-${UUID}.cjs`),
        path.join(folder, UUID.replace("0b", "1b")),
      ];
      for (const file of foreign) {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, file.endsWith("c".repeat(64)) || file.endsWith("d".repeat(64)) ? createSkinArchiveFixture(identity("c")) : "x".repeat(100));
      }
      const left: string[] = [
        path.join(folder, `prepare-${DEAD}-${UUID}.cjs`),
        path.join(folder, UUID),
      ];
      for (const file of left) fs.writeFileSync(file, "x");
      const old: Date = new Date(Date.now() - 2 * DAY);
      fs.utimesSync(left[1]!, old, old);
      const trim: IPageArchiveTrim = await trimPageArchives(store.root, EMPTY);
      assert.equal(trim.dropped.length, 1);
      assert.equal(trim.leftovers, 2);
      assert.deepEqual(foreign.filter((file) => !fs.existsSync(file)), []);
      assert.deepEqual(left.filter((file) => fs.existsSync(file)), []);
    });
  });

  test("counts the results of the compiler with the archives and drops both by their last use", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      const folder: string = path.join(store.cache, "compiler");
      fs.mkdirSync(folder, { recursive: true });
      const old: string = path.join(folder, `${"1".repeat(64)}.bin`);
      const late: string = path.join(folder, `${"2".repeat(64)}.bin`);
      const foreign: string = path.join(folder, "notes.bin");
      for (const [file, days] of [[old, 20], [late, 5], [foreign, 90]] as const) {
        fs.writeFileSync(file, "x".repeat(100));
        fs.utimesSync(file, new Date(NOW - days * DAY), new Date(NOW - days * DAY));
      }
      // The staging folders of a write that ended a day ago and of a young one.
      const [ended, young] = ["AbCd12", "zzzzzz"].map((suffix: string): string =>
        path.join(folder, `.render-${suffix}`),
      ) as [string, string];
      for (const [stage, days] of [[ended, 2], [young, 0.5]] as const) {
        fs.mkdirSync(stage);
        fs.writeFileSync(path.join(stage, "object"), "x".repeat(7));
        fs.utimesSync(stage, new Date(NOW - days * DAY), new Date(NOW - days * DAY));
      }
      const skin: string = store.skin("a", 10);
      const trim: IPageArchiveTrim = await trimPageArchives(
        store.root,
        { maximumBytes: 100 + fs.statSync(skin).size, maximumDays: null },
        NOW,
      );
      assert.deepEqual(names(trim), [old]);
      assert.equal(trim.leftovers, 1);
      assert.equal(trim.freed, 107);
      assert.equal(trim.kept, 100 + fs.statSync(skin).size);
      assert.deepEqual(
        [old, late, skin, foreign, ended, young].map((file) => fs.existsSync(file)),
        [false, true, true, true, false, true],
      );
    });
  });

  test("the compiler's storage trims after it stores, and a read renews the last use", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      store.settings({ archives: { maximumBytes: 52 } });
      const storage: IAutoMovieCompilerStorage = createCompilerStorage(store.root);
      const folder: string = path.join(store.cache, "compiler");
      const put = (address: string): Promise<boolean> =>
        storage.store({ address, expected: null, bytes: new Uint8Array(10) });
      assert.equal(await put("first"), true);
      const [first] = fs.readdirSync(folder) as [string];
      assert.equal(await put("second"), true);
      const second: string = fs.readdirSync(folder).find((name) => name !== first)!;
      const past = (name: string, days: number): void => {
        const at: Date = new Date(Date.now() - days * DAY);
        fs.utimesSync(path.join(folder, name), at, at);
      };
      past(first, 3);
      past(second, 2);
      assert.equal((await storage.read("first"))?.size, 10);
      assert.equal(await put("third"), true);
      // A file is its generation of 16 bytes and the object of 10. Three pass the 52: the one not read for longest goes.
      assert.notEqual(await storage.read("first"), null);
      assert.equal(await storage.read("second"), null);
      assert.notEqual(await storage.read("third"), null);
    });
  });

  test("reads the limit of a production and refuses another form", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      const read = (archives: unknown): unknown => {
        store.settings({ archives });
        return readPageArchiveLimit(store.root);
      };
      assert.deepEqual(read({ maximumBytes: 5 }), { maximumBytes: 5, maximumDays: 30 });
      assert.deepEqual(read({ maximumBytes: null, maximumDays: null }), { maximumBytes: null, maximumDays: null });
      for (const wrong of [[], "1", { maximumBytes: 0 }, { maximumDays: "3" }, { days: 3 }])
        assert.throws(() => read(wrong), /automovie\.archives/u);
    });
  });

  test("reclaims only dead child scripts in the actual program directory", async () => {
    await withStore(async (store) => {
      const folder = path.join(store.cache, "archive-programs");
      fs.mkdirSync(folder, { recursive: true });
      const dead = "prepare-" + DEAD + "-" + UUID + ".cjs";
      const others = ["prepare-" + process.pid + "-" + UUID + ".cjs", "prepare-notes.cjs", UUID, "entry.json"];
      for (const name of [dead, ...others]) fs.writeFileSync(path.join(folder, name), "abc");
      const trim = await trimPageArchives(store.root, EMPTY, NOW);
      assert.deepEqual([trim.leftovers, trim.freed], [1, 3]);
      assert.deepEqual(fs.readdirSync(folder).sort(), others.sort());
    });
  });

  test("stage trimming skips private writes, tickets and replaced generations", async () => {
    await withStore(async (store) => {
      const folder = path.join(store.cache, "archive-stages");
      fs.mkdirSync(folder, { recursive: true });
      const file = path.join(folder, "a".repeat(64));
      for (const name of [file, path.join(folder, UUID), path.join(folder, "notes")])
        fs.writeFileSync(name, "old");
      await withArchiveTicket(file, true, async () => {
        assert.equal(await trimCacheFolder(folder, 0), 3);
        assert.equal(fs.readFileSync(file, "utf8"), "old");
      });
      const lstat = promises.lstat;
      let reads = 0;
      const spy = vi.spyOn(promises, "lstat").mockImplementation((async (...args: Parameters<typeof lstat>) => {
        if (args[0] === file && ++reads === 2) {
          assert.equal(fs.existsSync(file + ".lock"), true);
          fs.writeFileSync(file + ".new", "new");
          fs.renameSync(file + ".new", file);
        }
        return lstat(...args);
      }) as typeof lstat);
      syncBuiltinESMExports();
      try {
        assert.equal(await trimCacheFolder(folder, 0), 3);
        assert.equal(reads, 2);
        assert.equal(fs.readFileSync(file, "utf8"), "new");
      } finally {
        spy.mockRestore();
        syncBuiltinESMExports();
      }
      assert.equal(await trimCacheFolder(folder, 0), 0);
      assert.deepEqual(fs.readdirSync(folder).sort(), [UUID, "notes"].sort());
    });
  });

  test("the command shows the archives without a change, trims to the limit and empties", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      store.settings({ archives: { maximumDays: 30 } });
      const old: string = store.skin("a", 40, Date.now());
      const late: string = store.skin("b", 1, Date.now());
      const shown: string = await runCacheCommand(store.root, []);
      assert.match(shown, /skin  .*\n.*skin  .*\n2 archives, .* 30 days/u);
      assert.equal(fs.existsSync(old), true);
      assert.match(await runCacheCommand(store.root, ["--trim"]), /^Dropped 1 archives/u);
      assert.deepEqual([old, late].map((file) => fs.existsSync(file)), [false, true]);
      assert.match(await runCacheCommand(store.root, ["--empty"]), /^Dropped 1 archives.*\n0 archives/u);
      await assert.rejects(runCacheCommand(store.root, ["--trim", "--empty"]), /not both/u);
    });
  });
});

const EMPTY: IStorageLimit = { maximumBytes: 0, maximumDays: 0 };

interface IStore {
  readonly root: string;
  readonly cache: string;
  /** Write `automovie` of the production's package.json. */
  settings(value: object): void;
  /** Store a skin that was last used this many days before `now`. */
  skin(digit: string, days: number, now?: number): string;
  archive(producer: string, digit: string, days: number): string;
}

function identity(digit: string): string {
  return `sha256:${digit.repeat(64)}`;
}

function names(trim: IPageArchiveTrim): string[] {
  return trim.dropped.map(({ file }: IStoredPageArchive): string => file);
}

async function withStore(run: (store: IStore) => Promise<void>): Promise<void> {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-archives-"));
  const cache: string = path.join(root, ".cache", "automovie");
  function write(folder: string, digit: string, bytes: Buffer, at: number): string {
    const file: string = path.join(cache, folder, digit.repeat(64));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, bytes);
    fs.utimesSync(file, new Date(at), new Date(at));
    return file;
  }
  try {
    await run({
      root,
      cache,
      settings: (automovie: object): void =>
        fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ automovie })),
      skin: (digit: string, days: number, now: number = NOW): string =>
        write(path.join("archive", "skin"), digit, createSkinArchiveFixture(identity(digit)), now - days * DAY),
      archive: (producer: string, digit: string, days: number): string =>
        write(path.join("archive", producer), digit, createSkinArchiveFixture(identity(digit), 7, undefined, { producer }), NOW - days * DAY),
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

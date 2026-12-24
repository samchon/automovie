import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { runCacheCommand } from "../cache/runCacheCommand";
import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import type { IPageArchiveHolds } from "./IPageArchiveHolds";
import type { IPageArchiveLimit } from "./IPageArchiveLimit";
import type { IPageArchiveTrim } from "./IPageArchiveTrim";
import type { IStoredPageArchive } from "./IStoredPageArchive";
import { createPageArchiveHolds } from "./createPageArchiveHolds";
import { readPageArchiveLimit } from "./readPageArchiveLimit";
import { trimPageArchives } from "./trimPageArchives";

const DAY: number = 24 * 60 * 60_000;
const NOW: number = Date.UTC(2026, 0, 31);
const UUID: string = "0b4e0f52-6f0e-4d5a-9c3b-1f2e3d4c5b6a";
/** A number above every process number of the supported systems. */
const DEAD: number = 2 ** 31 - 1;

describe("trimPageArchives", () => {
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
      await holds.release();
      assert.deepEqual(names(await trimPageArchives(store.root, EMPTY)), [used]);
    });
  });

  test("touches no file of another form, and removes what a stopped preparation left", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      const folder: string = path.dirname(store.skin("a", 40));
      const foreign: string[] = [
        path.join(folder, "notes.txt"),
        // The name of an archive with another content.
        path.join(folder, "b".repeat(64)),
        // An archive in a folder of another version.
        path.join(store.cache, "human-skin", "v2", "c".repeat(64)),
        path.join(store.cache, "human-skin", "mine", "d".repeat(64)),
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

  test("the command shows the archives without a change, trims to the limit and empties", async () => {
    await withStore(async (store: IStore): Promise<void> => {
      store.settings({ archives: { maximumDays: 30 } });
      const old: string = store.skin("a", 40, Date.now());
      const late: string = store.skin("b", 1, Date.now());
      const shown: string = await runCacheCommand(store.root, []);
      assert.match(shown, /human-skin v1 .*\n.*human-skin v1 .*\n2 archives, .* 30 days/u);
      assert.equal(fs.existsSync(old), true);
      assert.match(await runCacheCommand(store.root, ["--trim"]), /^Dropped 1 archives/u);
      assert.deepEqual([old, late].map((file) => fs.existsSync(file)), [false, true]);
      assert.match(await runCacheCommand(store.root, ["--empty"]), /^Dropped 1 archives.*\n0 archives/u);
      await assert.rejects(runCacheCommand(store.root, ["--trim", "--empty"]), /not both/u);
    });
  });
});

const EMPTY: IPageArchiveLimit = { maximumBytes: 0, maximumDays: 0 };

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
    const file: string = path.join(cache, folder, "v1", digit.repeat(64));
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
        write("human-skin", digit, createSkinArchiveFixture(identity(digit)), now - days * DAY),
      archive: (producer: string, digit: string, days: number): string =>
        write(path.join("archive", producer), digit, createSkinArchiveFixture(identity(digit), 7, "1", undefined, { producer }), NOW - days * DAY),
    });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

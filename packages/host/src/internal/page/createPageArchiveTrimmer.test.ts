import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import type { IPageArchiveTrimmer } from "./IPageArchiveTrimmer";
import { createPageArchiveTrimmer } from "./createPageArchiveTrimmer";

const DAY: number = 24 * 60 * 60_000;
let root: string;
let folder: string;

beforeEach((): void => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-trimmer-"));
  folder = path.join(root, ".cache", "automovie", "compiler");
  fs.mkdirSync(folder, { recursive: true });
});

afterEach((): void => {
  vi.restoreAllMocks();
  fs.rmSync(root, { recursive: true, force: true });
});

/** A result of 10 bytes that nobody used for so many days, as another process leaves it. */
function leave(digit: string, days: number): string {
  const file: string = path.join(folder, `${digit.repeat(64)}.bin`);
  fs.writeFileSync(file, "x".repeat(10));
  const at: Date = new Date(Date.now() - days * DAY);
  fs.utimesSync(file, at, at);
  return file;
}

describe("createPageArchiveTrimmer", (): void => {
  test("lists the store at the first archive, when the limit can be passed and at the close", async (): Promise<void> => {
    const trimmer: IPageArchiveTrimmer = createPageArchiveTrimmer(root, { maximumBytes: 100, maximumDays: 30 });
    leave("a", 1);
    const old: string = leave("b", 40);
    await trimmer.stored(10);
    assert.equal(fs.existsSync(old), false);

    // 10 bytes were kept: 90 more fit, and the store is not looked at.
    leave("b", 40);
    await trimmer.stored(60);
    await trimmer.stored(30);
    assert.equal(fs.existsSync(old), true);
    await trimmer.stored(1);
    assert.equal(fs.existsSync(old), false);

    leave("b", 40);
    await trimmer.close();
    assert.equal(fs.existsSync(old), true, "nothing was stored since");
    await trimmer.stored(1);
    await trimmer.close();
    assert.equal(fs.existsSync(old), false);
  });

  test("tells a store that cannot be listed, and lists it again at the next archive", async (): Promise<void> => {
    const told = vi.spyOn(console, "error").mockImplementation((): void => undefined);
    const trimmer: IPageArchiveTrimmer = createPageArchiveTrimmer(root, { maximumBytes: null, maximumDays: 30 });
    fs.rmdirSync(folder);
    fs.writeFileSync(folder, "");
    await trimmer.stored(10);
    assert.equal(told.mock.calls.length, 1);

    fs.rmSync(folder);
    fs.mkdirSync(folder);
    const old: string = leave("b", 40);
    await trimmer.stored(10);
    assert.equal(fs.existsSync(old), false);
    assert.equal(told.mock.calls.length, 1);
  });
});

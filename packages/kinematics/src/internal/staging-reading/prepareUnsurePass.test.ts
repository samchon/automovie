import type { IAutoMovieStagingAddress } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IReadingEntry } from "./IReadingEntry";
import { prepareUnsurePass } from "./prepareUnsurePass";

const addressOf = (path: string, ...passes: readonly number[]): IAutoMovieStagingAddress => ({ path: path.split("/"), passes });

/** One occurrence, of which only its kind, its address and whether it is open are read here. */
const entryOf = (type: "cycle" | "group", open: boolean, address: IAutoMovieStagingAddress): IReadingEntry =>
  ({ node: { type, id: address.path.at(-1)! }, open, address }) as unknown as IReadingEntry;

test("only what a later pass of an open cycle holds may never come", (): void => {
  const isUnsure = prepareUnsurePass([
    entryOf("cycle", true, addressOf("walks")),
    entryOf("cycle", false, addressOf("waves")),
    entryOf("group", true, addressOf("either")),
    // A cycle within the second pass of another one.
    entryOf("cycle", true, addressOf("days/hours", 1)),
  ]);
  for (const [path, passes, unsure] of [
    ["walks/step", [0], false], ["walks/step", [1], true], ["walks/step/lift", [2], true], ["walks", [], false],
    ["waves/up", [3], false], ["either/one", [2], false], ["walkers/step", [1], false],
    ["days/hours/bell", [1, 1], true], ["days/hours/bell", [1, 0], false], ["days/hours/bell", [0, 1], false],
  ] as const)
    assert.equal(isUnsure(addressOf(path, ...passes)), unsure, `${path} in ${passes.join()}`);
  assert.equal(isUnsure(null), false);
});

test("the entries are looked through once, however many addresses are asked", (): void => {
  let looked: number = 0;
  const cycle: IReadingEntry = entryOf("cycle", true, addressOf("walks"));
  const counted: readonly IReadingEntry[] = Array.from({ length: 40 }, () => ({ ...cycle, get node(): IReadingEntry["node"] {
    ++looked;
    return cycle.node;
  } }));
  const isUnsure = prepareUnsurePass(counted);
  for (let pass: number = 0; pass < 50; ++pass) assert.equal(isUnsure(addressOf("walks/step", pass)), pass > 0);
  assert.equal(looked, counted.length);
});

test("a nonmember does not walk each of the open cycles", () => {
  for (const count of [32, 64]) {
    let reads = 0;
    const entries = Array.from({ length: count }, (_, index) =>
      entryOf("cycle", true, { get path() { ++reads; return ["outer", String(index)]; }, passes: [3] }));
    assert.equal(reads, count);
    reads = 0;
    const unsure = prepareUnsurePass(entries);
    assert.equal(reads, count);
    for (let i = 0; i < count; ++i) {
      assert.equal(unsure(addressOf("outer/other", 3, 1)), false);
      assert.equal(unsure(addressOf("outer/0/step", 2, 1)), false);
      assert.equal(unsure(addressOf("outer/0/step", 3, 1)), true);
    }
    assert.equal(reads, count);
  }
});

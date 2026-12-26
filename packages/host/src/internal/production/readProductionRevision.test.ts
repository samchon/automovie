import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { afterEach, beforeEach, describe, test, vi } from "vitest";

import { readProductionRevision } from "./readProductionRevision";

const COMMIT: string = "0123456789abcdef0123456789abcdef01234567";

/** What Git answers. No process starts: the text follows the porcelain v2 format of `git status`. */
let answer: () => string;
const asked: (readonly string[])[] = [];

beforeEach((): void => {
  asked.length = 0;
  vi.spyOn(childProcess, "execFileSync").mockImplementation(((program: string, args: readonly string[]): string => {
    asked.push([program, ...args]);
    return answer();
  }) as never);
  syncBuiltinESMExports();
});

afterEach((): void => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
});

/** The branch headers with the lines of changed files. */
function status(oid: string, files: readonly string[] = [], end: string = "\n"): string {
  return [`# branch.oid ${oid}`, "# branch.head master", ...files, ""].join(end);
}

describe("readProductionRevision", (): void => {
  test("is unrecorded without Git, outside a checkout and before the first commit", (): void => {
    answer = (): never => {
      throw new Error("fatal: not a git repository");
    };
    assert.equal(readProductionRevision("film"), "unrecorded");
    answer = (): string => status("(initial)", ["? film.ts"]);
    assert.equal(readProductionRevision("film"), "unrecorded");
  });

  test("names the commit, and marks any changed, renamed, conflicting or untracked file", (): void => {
    const blob: string = "a".repeat(40);
    for (const [files, expected] of [
      [[], COMMIT],
      [[`1 .M N... 100644 100644 100644 ${blob} ${blob} film.ts`], `${COMMIT}+changes`],
      [[`2 R. N... 100644 100644 100644 ${blob} ${blob} R100 new.ts\told.ts`], `${COMMIT}+changes`],
      [[`u UU N... 100644 100644 100644 100644 ${blob} ${blob} ${blob} film.ts`], `${COMMIT}+changes`],
      [["? new.ts"], `${COMMIT}+changes`],
    ] as const)
      for (const end of ["\n", "\r\n"]) {
        answer = (): string => status(COMMIT, files, end);
        assert.equal(readProductionRevision("film"), expected);
      }
    // It asks about the production's own files only, so a neighbour's change marks nothing.
    assert.deepEqual(asked[0]!.slice(0, 4), ["git", "-C", "film", "status"]);
    assert.deepEqual(asked[0]!.slice(-2), ["--", "."]);
  });
});

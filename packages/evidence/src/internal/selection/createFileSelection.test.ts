import { EvidenceFileGlob } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { test } from "vitest";

import type { IFileSelection } from "./IFileSelection";
import { createFileSelection } from "./createFileSelection";

test("decides every file and folder as the checker does", (): void => {
  const patterns: readonly string[][] = [
    ["**/*.md", "!**/index.md"],
    ["a/**/b/*.md"],
    ["**/001-p/**/*"],
    ["???-*.md"],
    ["a/**", "!a/x/**", "a/x/keep.md"],
    ["[a]/(b)*.md"],
    ["./a\\**\\b/*.md", "!./a\\x\\"],
    ["a/**/**/**/**/**/b"],
    ["*"],
    ["**"],
  ];
  const locations: readonly string[] = [
    "index.md",
    ".",
    "./a/index.md",
    "a",
    "a/",
    "a/index.md",
    "a\\b\\c.md",
    "a/b/c.md",
    "a/z/y/b/c.md",
    "a/x",
    "a/x/keep.md",
    "a/x/other.md",
    "a/c/c/c/c/c/c/c/c/c/c/c/c/c/c/c/c/c/c/c/c/d",
    "film/001-p/e/s.md",
    "가😀1-.md",
    "[a]/(b)c.md",
    "a/(b)c.md",
    ".h/n.md",
  ];
  for (const pattern of patterns) {
    const checker: EvidenceFileGlob = new EvidenceFileGlob(pattern);
    const selection: IFileSelection = createFileSelection(pattern);
    for (const location of locations) {
      const label: string = `${pattern.join(" ")} at ${location}`;
      assert.equal(selection.matches(location), checker.matches(location), label);
      assert.equal(
        selection.enters(location),
        checker.couldMatchDescendant(location),
        label,
      );
    }
  }
});

test("matches deep paths as the checker does", (): void => {
  const patterns: readonly string[] = [
    "a/**/**/**/**/**/b/*.md",
    "!**/index.md",
  ];
  const candidates: readonly string[] = [
    "a/c/c/c/c/c/c/c/c/c/c/c/c/b/scene.md",
    "a/c/c/c/c/c/c/c/c/c/c/c/c/b/index.md",
    "a/c/c/c/c/c/c/c/c/c/c/c/c/d",
    "a/b",
    "b/scene.md",
  ];
  const checker: EvidenceFileGlob = new EvidenceFileGlob(patterns);
  const expected: readonly [string, boolean, boolean][] = candidates.map(
    (candidate: string): [string, boolean, boolean] => [
      candidate,
      checker.matches(candidate),
      checker.couldMatchDescendant(candidate),
    ],
  );
  const selection: IFileSelection = createFileSelection(patterns);
  for (const [candidate, matches, enters] of expected) {
    assert.equal(selection.matches(candidate), matches, candidate);
    assert.equal(selection.enters(candidate), enters, candidate);
  }
});

test("separated recursive wildcards consume names without a memo map or repeated suffix copies", () => {
  const source = readFileSync(join(__dirname, "createFileSelection.ts"), "utf8");
  const body = stripTypeScriptTypes(source).replace("export function createFileSelection", "function createFileSelection");
  let comparisons = 0;
  let copied = 0;
  let allocations = 0;
  let writes = 0;
  class ObservedPattern extends RegExp {
    override test(value: string): boolean {
      ++comparisons;
      return super.test(value);
    }
  }
  class ObservedMap extends Map<unknown, unknown> {
    public constructor() {
      super();
      ++allocations;
    }
    override set(key: unknown, value: unknown): this {
      ++writes;
      return super.set(key, value);
    }
  }
  // Separate lexical bindings leave the test process and its prototypes untouched.
  const observe = (program: string): typeof createFileSelection => runInNewContext(`
    const slice = Array.prototype.slice;
    Array.prototype.slice = function (...args) {
      const result = slice.apply(this, args);
      recordCopies(result.length);
      return result;
    };
  ` + program + "\ncreateFileSelection", {
    RegExp: ObservedPattern, Map: ObservedMap,
    recordCopies: (length: number) => { copied += length; },
  });
  const create = observe(body);
  const patterns = ["a/**/c/**/c/**/b"];
  const wasteful = observe(body.replace("while (pathIndex < names.length) {",
    "while (pathIndex < names.length) { names.slice(pathIndex);"))(patterns);
  const actual = createFileSelection(patterns);
  const counted = create(patterns);
  const reference = new EvidenceFileGlob(patterns);
  for (const size of [8, 16]) {
    for (const occurrences of [0, 1, 2, size]) {
      const middle = Array.from({ length: size }, (_, i) => i < occurrences ? "c" : "x");
      for (const end of ["b", "other"]) {
        const location = ["a", ...middle, end].join("/");
        const expected = occurrences >= 2 && end === "b";
        assert.equal(reference.matches(location), expected);
        assert.equal(actual.matches(location), expected);
        comparisons = 0;
        copied = 0;
        const before = allocations;
        const prior = writes;
        assert.equal(counted.matches(location), expected);
        assert.ok(comparisons > 0 && comparisons <= size + 2);
        assert.equal(counted.enters(location), reference.couldMatchDescendant(location));
        assert.equal(actual.enters(location), reference.couldMatchDescendant(location));
        assert.equal(allocations, before);
        assert.equal(writes, prior);
        assert.equal(copied, 0);
        assert.equal(wasteful.matches(location), expected);
        assert.ok(copied > size + 2);
      }
    }
  }
});

test("invalid file selections fail before traversal", () => {
  for (const [pattern, reason] of [
    ["", /must not be empty/u], ["!", /followed by a glob/u],
    ["/root", /relative to its population root/u], ["C:/root", /relative to its population root/u],
    ["a/../b", /escapes its root/u], ["a//b", /empty segment/u],
  ] as const) assert.throws(() => createFileSelection([pattern]), reason);
});

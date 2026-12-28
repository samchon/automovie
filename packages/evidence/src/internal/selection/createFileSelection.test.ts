import { EvidenceFileGlob } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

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

test("matches paths iteratively without allocating a memo map per test", (): void => {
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
  const setSpy = vi.spyOn(Map.prototype, "set");
  try {
    for (const [candidate, matches, enters] of expected) {
      assert.equal(selection.matches(candidate), matches, candidate);
      assert.equal(selection.enters(candidate), enters, candidate);
    }
    assert.equal(setSpy.mock.calls.length, 0);
  } finally {
    setSpy.mockRestore();
  }
});

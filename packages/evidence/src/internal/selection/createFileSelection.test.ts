import { EvidenceFileGlob } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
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

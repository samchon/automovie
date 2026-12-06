import assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "node:test";

import { deriveScaffoldProjectName } from "./deriveScaffoldProjectName";

test("derives portable npm names from the target basename", () => {
  const names: readonly [string, string][] = [
    ["my-film_2.0", "my-film_2.0"],
    [path.join("Parent Dir", "My Film (2026)"), "my-film-2026"],
    ["_hidden.", "hidden"],
    ["..dots--", "dots"],
    ["___", "automovie-examples"],
    ["", "automovie-examples"],
    ["a".repeat(300), "a".repeat(214)],
  ];
  for (const [directory, expected] of names)
    assert.equal(deriveScaffoldProjectName(directory), expected);
});

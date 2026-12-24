import assert from "node:assert/strict";
import { test } from "vitest";

import { derivePackageName } from "./derivePackageName";

test("spells folder names of any script in npm's letters", (): void => {
  const names: readonly [string, string][] = [
    ["my-film_2.0", "my-film_2.0"],
    ["My Film (2026)", "my-film-2026"],
    ["_hidden.", "hidden"],
    ["장면", "jangmyeon"],
    ["결말".normalize("NFD"), "gyeolmal"],
    ["Ταινία", "tainia"],
  ];
  for (const [folder, expected] of names)
    assert.equal(derivePackageName(folder), expected);
});

test("numbers a name another member holds", (): void => {
  assert.equal(
    derivePackageName("Film", new Set(["film", "film-2"])),
    "film-3",
  );
});

test("asks for a name instead of inventing one", (): void => {
  for (const folder of ["___", "", "node_modules"])
    assert.throws((): string => derivePackageName(folder), /with --name/u);
});

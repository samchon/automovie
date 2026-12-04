import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";

import { isProductionCheckPathWithin } from "./isProductionCheckPathWithin";

test("admits the project and descendants by native path segments", () => {
  const root: string = path.resolve("projects", "film");
  for (const [candidate, expected] of [
    [root, true],
    [path.join(root, "src", "film.ts"), true],
    [path.join(root, "..hidden", "film.ts"), true],
    [path.join(root, ".."), false],
    [path.join(root, "..", "film-archive", "film.ts"), false],
    [path.join(root, "assets", "..", "..", "outside.ts"), false],
  ] as const)
    assert.equal(isProductionCheckPathWithin(root, candidate), expected);
});

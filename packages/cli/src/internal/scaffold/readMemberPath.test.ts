import assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "vitest";

import { readMemberPath } from "./readMemberPath";

const ROOT: string = path.resolve("studio");

test("reads a folder at any depth inside the workspace", (): void => {
  const cases: readonly [string, string][] = [
    ["film", "film"],
    ["./ads/spring/장면", "ads/spring/장면"],
    [path.join(ROOT, "movies", "console"), "movies/console"],
    ["movies/../COM10.txt", "COM10.txt"],
  ];
  for (const [typed, expected] of cases)
    assert.equal(readMemberPath(ROOT, typed), expected);
});

test("refuses the root, a folder outside it and a nonportable name", (): void => {
  for (const typed of [".", "..", "../film", path.dirname(ROOT)])
    assert.throws((): string => readMemberPath(ROOT, typed), /inside the workspace/u);
  for (const typed of ["films/nul", "COM1.txt/film", "lpt³", "a/film?"])
    assert.throws((): string => readMemberPath(ROOT, typed), /folder name/u);
});

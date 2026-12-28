import assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "vitest";

import { isPageArchiveProducer } from "./isPageArchiveProducer";
import { resolvePageArchive } from "./resolvePageArchive";

test("takes any well-formed name", () => {
  for (const name of ["skin", "cloth-bake", "horse2-skin", "a".repeat(64)])
    assert.equal(isPageArchiveProducer(name), true, name);
  for (const name of ["", "Cloth", "cloth/bake", "..", "cloth-", "a".repeat(65)])
    assert.equal(isPageArchiveProducer(name), false, name);
});

test("addresses an archive by its producer, identity and program", () => {
  const find = (producer: string, hash: string, program: string): string =>
    resolvePageArchive(path.join(__dirname, "archive"), producer, hash, program).file;
  const files: string[] = [
    find("cloth-bake", "a", "b"),
    find("horse-skin", "a", "b"),
    find("cloth-bake", "c", "b"),
    find("cloth-bake", "a", "c"),
  ];
  for (const file of files)
    assert.match(file, /[\\/]archive[\\/](?:cloth-bake|horse-skin)[\\/][\da-f]{64}$/u);
  assert.equal(new Set(files).size, files.length);
});

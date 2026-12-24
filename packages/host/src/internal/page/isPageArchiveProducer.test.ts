import assert from "node:assert/strict";
import { test } from "vitest";

import { isPageArchiveProducer } from "./isPageArchiveProducer";
import { resolvePageArchive } from "./resolvePageArchive";

test("takes any well-formed name", () => {
  for (const name of ["skin", "cloth-bake", "horse2-skin", "a".repeat(64)])
    assert.equal(isPageArchiveProducer(name), true, name);
  for (const name of ["", "Cloth", "cloth/bake", "..", "cloth-", "a".repeat(65)])
    assert.equal(isPageArchiveProducer(name), false, name);
});

test("addresses an archive by its producer, version, identity and SDK", () => {
  const find = (producer: string, version: string, hash: string, sdk: string): string =>
    resolvePageArchive(__dirname, producer, version, hash, sdk).file;
  const files: string[] = [
    find("cloth-bake", "v1", "a", "b"),
    find("horse-skin", "v1", "a", "b"),
    find("cloth-bake", "v2", "a", "b"),
    find("cloth-bake", "v1", "c", "b"),
    find("cloth-bake", "v1", "a", "c"),
  ];
  for (const file of files)
    assert.match(file, /[\\/]archive[\\/](?:cloth-bake|horse-skin)[\\/]v[12][\\/][\da-f]{64}$/u);
  assert.equal(new Set(files).size, files.length);
});

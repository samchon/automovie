import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_PRODUCER } from "./HUMAN_SKIN_PRODUCER";
import { resolvePageArchiveProducer } from "./resolvePageArchiveProducer";

test("takes any well-formed name and keeps the record of the human skin", () => {
  assert.equal(resolvePageArchiveProducer("human-skin"), HUMAN_SKIN_PRODUCER);
  const cloth = resolvePageArchiveProducer("cloth-bake")!;
  const horse = resolvePageArchiveProducer("horse-skin")!;
  assert.deepEqual(
    [cloth.prepares, cloth.signed, cloth.folder],
    ["prepareArchive", true, ["archive", "cloth-bake"]],
  );
  assert.match(cloth.address("a", "b"), /^sha256:[\da-f]{64}$/u);
  assert.notEqual(cloth.address("a", "b"), horse.address("a", "b"));
  assert.notEqual(cloth.address("a", "b"), cloth.address("a", "c"));
  for (const name of ["", "Cloth", "cloth/bake", "..", "cloth-", "a".repeat(65)])
    assert.equal(resolvePageArchiveProducer(name), null, name);
});

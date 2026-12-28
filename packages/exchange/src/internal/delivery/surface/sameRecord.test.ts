import assert from "node:assert/strict";
import { test } from "vitest";

import { sameRecord } from "./sameRecord";

/** A record whose one leaf lies the given number of levels deep and counts its reads. */
function nested(depth: number, leaf: number, count: () => void): unknown {
  let record: unknown = {
    get leaf(): number {
      count();
      return leaf;
    },
  };
  for (let level: number = 1; level < depth; ++level) record = { inner: record };
  return record;
}

test("sameRecord reads each member once however deep it lies", (): void => {
  for (const depth of [1, 4, 10]) {
    let reads: number = 0;
    const count = (): void => void ++reads;
    assert.equal(sameRecord(nested(depth, 2, count), nested(depth, 2, (): void => {})), true);
    assert.equal(reads, 1);
    assert.equal(sameRecord(nested(depth, 2, count), nested(depth, 3, (): void => {})), false);
  }
});

test("sameRecord tells a member that only one record defines", (): void => {
  const plain = { id: "cloth", color: { r: 1 } };
  for (const [extra, same] of [[undefined, true], [null, false], [0, false]] as const) {
    assert.equal(sameRecord(plain, { ...plain, color: { r: 1, a: extra } }), same);
    assert.equal(sameRecord({ ...plain, color: { r: 1, a: extra } }, plain), same);
  }
  assert.equal(sameRecord([1, 2], [1, 2, 3]), false);
  assert.equal(sameRecord([1, 2, 3], [1, 2, 3]), true);
});

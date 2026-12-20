import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { hashFnv1a32 } from "./hashFnv1a32";

// 32-bit FNV-1a; vectors from Fowler, Noll and Vo's reference test suite.
describe("hashFnv1a32", (): void => {
  test("matches the FNV-1a 32-bit reference vectors", (): void => {
    assert.equal(hashFnv1a32(""), 0x811c9dc5);
    assert.equal(hashFnv1a32("a"), 0xe40c292c);
    assert.equal(hashFnv1a32("foobar"), 0xbf9cf968);
  });

  test("returns an unsigned 32-bit integer", (): void => {
    const seed: number = hashFnv1a32("0:shot:event|12");
    assert.ok(Number.isInteger(seed) && seed >= 0 && seed < 2 ** 32);
  });
});

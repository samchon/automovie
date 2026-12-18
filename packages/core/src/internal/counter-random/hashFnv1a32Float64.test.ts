import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { hashFnv1a32Float64 } from "./hashFnv1a32Float64";

describe("hashFnv1a32Float64", (): void => {
  test("returns the offset basis for no values", (): void => {
    assert.equal(hashFnv1a32Float64([]), "811c9dc5");
    assert.equal(hashFnv1a32Float64([[]]), "811c9dc5");
  });

  test("folds the groups as one sequence", (): void => {
    assert.equal(
      hashFnv1a32Float64([[1, 2], [3]]),
      hashFnv1a32Float64([[1, 2, 3]]),
    );
    assert.notEqual(
      hashFnv1a32Float64([[1, 2, 3]]),
      hashFnv1a32Float64([[3, 2, 1]]),
    );
  });

  test("folds the little-endian bytes of one binary64 zero", (): void => {
    let hash: number = 0x811c9dc5;
    for (let byte: number = 0; byte < 8; ++byte)
      hash = Math.imul(hash, 0x01000193) >>> 0;
    assert.equal(hashFnv1a32Float64([[0]]), hash.toString(16).padStart(8, "0"));
  });
});

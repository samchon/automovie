import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { swapMeshOrdinals } from "./swapMeshOrdinals";

describe("swapMeshOrdinals", () => {
  test("exchanges two entries and leaves the rest", () => {
    const order: Int32Array = Int32Array.from([5, 6, 7, 8]);
    swapMeshOrdinals(order, 0, 3);
    assert.deepEqual(Array.from(order), [8, 6, 7, 5]);
    swapMeshOrdinals(order, 2, 2);
    assert.deepEqual(Array.from(order), [8, 6, 7, 5]);
  });
});

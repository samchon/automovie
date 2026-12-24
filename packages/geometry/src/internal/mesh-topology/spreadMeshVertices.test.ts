import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { spreadMeshVertices } from "./spreadMeshVertices";

/** A strip of triangles, each of three successive vertices. */
const STRIP: number[] = Array.from({ length: 6 }, (_, i: number) => [
  i,
  i + 1,
  i + 2,
]).flat();

describe("spreadMeshVertices", (): void => {
  test("each ring reaches the triangles that touch the last one", (): void => {
    const sorted = (rings?: number): number[] =>
      spreadMeshVertices(STRIP, [0, 0], rings).sort(
        (a: number, b: number): number => a - b,
      );
    assert.deepEqual(sorted(0), [0]);
    assert.deepEqual(sorted(), [0, 1, 2]);
    assert.deepEqual(sorted(2), [0, 1, 2, 3, 4]);
    assert.deepEqual(sorted(9), [0, 1, 2, 3, 4, 5, 6, 7]);
  });

  test("keeps a vertex without a triangle and spreads from none", (): void => {
    assert.deepEqual(spreadMeshVertices(STRIP, [9]), [9]);
    assert.deepEqual(spreadMeshVertices(STRIP, []), []);
  });
});

import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPhysicalVertices } from "./prepareHumanPhysicalVertices";
import { weldHumanSkinCopies } from "./weldHumanSkinCopies";

test("joins the copies of a seam and keeps the two rims of a closed mouth apart", (): void => {
  // Vertices 2 and 4 are copies of 0 and 1. Vertex 3 is the opposite rim, a
  // tenth of a micrometre from 1.
  const x: number[] = [0, 1, -0, 1 + 1e-7, 1];
  const first: Int32Array = weldHumanSkinCopies(
    x.flatMap((v: number): number[] => [v, 0, 0]),
  );
  assert.deepEqual(first, Int32Array.of(0, 1, 0, 3, 1));
  assert.deepEqual(prepareHumanPhysicalVertices(first)?.vertices, [
    0, 1, 0, null, 1,
  ]);
});

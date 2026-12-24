import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listSkinReach } from "./listSkinReach";

/** A strip of four triangles over six points in a row of two, and a seventh and eighth copy of the points 4 and 5. */
const POSITIONS: readonly number[] = [0, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 2, 0, 0, 2, 1, 0, 2, 0, 0, 2, 1, 0, 3, 0, 0];

function reach(moved: readonly number[] | null, normals: readonly number[] | null): readonly number[] {
  return [...listSkinReach({
    positions: POSITIONS, normals, indices: [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 6, 7, 8],
    skin: { ...(moved && { correctives: { moved } }) },
  } as unknown as IAutoMovieMesh)];
}

test("reaches every corner of a face that turns, over a seam of a smooth surface", (): void => {
  const flat: readonly number[] = POSITIONS.map((_, i) => (i % 3 === 2 ? 1 : 0));
  assert.deepEqual(reach([0], flat), [0, 1, 2]);
  // The points 6 and 7 are the points 4 and 5 again, so the face behind them turns too.
  assert.deepEqual(reach([5], flat), [3, 4, 5, 6, 7, 8]);
  // Without normals each copy is shaded by its own faces.
  assert.deepEqual(reach([5], null), [3, 4, 5]);
  assert.deepEqual(reach(null, flat), []);
});

import type { IAutoMovieDetailedMeshRayHit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { countGarmentCrossings } from "./countGarmentCrossings";

test("one pass groups by the first distance, including the nanometre endpoint", (): void => {
  let reads: number = 0;
  const ordered: IAutoMovieDetailedMeshRayHit[] = hits(
    [0, true], [1e-9, false], [1.5e-9, true], [3e-9, false], [3e-9, false],
  ).map((hit: IAutoMovieDetailedMeshRayHit): IAutoMovieDetailedMeshRayHit => ({
    ...hit,
    get distance(): number {
      ++reads;
      return hit.distance;
    },
  }));
  // The grazing pair cancels. A separate entrance and a shared exit balance.
  assert.equal(countGarmentCrossings(ordered), 0);
  assert.equal(reads, ordered.length);
});

/** Hits in distance order, each as a distance and whether its outer side faces the ray. */
function hits(...rows: [number, boolean][]): IAutoMovieDetailedMeshRayHit[] {
  return rows.map(([distance, frontFacing]: [number, boolean], triangle: number): IAutoMovieDetailedMeshRayHit =>
    ({ distance, triangle, barycentric: [1 / 3, 1 / 3, 1 / 3], frontFacing }));
}

test("crossings count each surface once by the side the ray passes through", (): void => {
  assert.equal(countGarmentCrossings([]), 0);
  // Entering and leaving one body, or leaving the body around the origin.
  assert.equal(countGarmentCrossings(hits([0.1, true], [0.2, false])), 0);
  assert.equal(countGarmentCrossings(hits([0.1, false])), 1);
  // Leaving a body entered inside another one, then that one.
  assert.equal(countGarmentCrossings(hits([0.1, true], [0.2, false], [0.3, false])), 1);
  // Both neighbours of an edge, or a whole fan at a corner, are one crossing.
  assert.equal(countGarmentCrossings(hits([0.1, true], [0.1, true], [0.2, false])), 0);
  assert.equal(countGarmentCrossings(hits([0.1, false], [0.1 + 1e-10, false], [0.1 + 2e-10, false])), 1);
  // A ray grazing a fold touches both sides and crosses neither.
  assert.equal(countGarmentCrossings(hits([0.1, true], [0.1, false], [0.2, false])), 1);
  // Surfaces apart by more than the tie are separate crossings.
  assert.equal(countGarmentCrossings(hits([0.1, false], [0.1 + 2e-9, false])), 2);
  // Inside-out skin counts with its own sign.
  assert.equal(countGarmentCrossings(hits([0.1, true])), -1);
});

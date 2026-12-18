import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanStoredSkinRows } from "./IHumanStoredSkinRows";
import { restoreHumanSkinRows } from "./restoreHumanSkinRows";
import { storeHumanSkinRows } from "./storeHumanSkinRows";

/**
 * A single joint, a row with a zero between two weights, a full row and a row
 * whose empty slot names another joint.
 */
const BONES: Uint16Array = Uint16Array.of(
  7, 7, 7, 7, 3, 5, 9, 3, 1, 2, 3, 4, 6, 8, 6, 6,
);
const WEIGHTS: Float32Array = Float32Array.of(
  1, 0, 0, 0, 0.5, 0, 0.5, 0, 0.25, 0.25, 0.25, 0.25, 1, 0, 0, 0,
);

test("stored rows drop their padding and restore every slot", (): void => {
  const stored: IHumanStoredSkinRows = storeHumanSkinRows(BONES, WEIGHTS, 4);
  assert.deepEqual(stored.rowLengths, Uint8Array.of(1, 3, 4, 2));
  assert.equal(stored.boneIndices.length, 10);
  assert.deepEqual(restoreHumanSkinRows(stored, 4, 4), {
    boneIndices: BONES,
    weights: WEIGHTS,
  });
});

test("rows that do not fill the skin are refused", (): void => {
  const stored: IHumanStoredSkinRows = storeHumanSkinRows(BONES, WEIGHTS, 4);
  for (const change of [
    { rowLengths: Uint8Array.of(1, 3, 4) },
    { rowLengths: Uint8Array.of(1, 4, 4, 2) },
    { rowLengths: Uint8Array.of(0, 4, 4, 2) },
    { rowLengths: Uint8Array.of(1, 2, 5, 2) },
    { weights: stored.weights.subarray(1) },
    { boneIndices: stored.boneIndices.subarray(1) },
  ])
    assert.throws(
      (): unknown => restoreHumanSkinRows({ ...stored, ...change }, 4, 4),
      /do not match/u,
    );
});

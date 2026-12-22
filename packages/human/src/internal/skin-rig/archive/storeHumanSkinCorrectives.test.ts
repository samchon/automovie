import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanBodyCorrectiveTemplate } from "../../body-correctives/readHumanBodyCorrectiveTemplate";
import { restoreHumanSkinCorrectives } from "./restoreHumanSkinCorrectives";
import { storeHumanSkinCorrectives } from "./storeHumanSkinCorrectives";

test("corrective transfer keeps residual motion and sparse vertex order", (): void => {
  const { network, indices } = readHumanBodyCorrectiveTemplate();
  const binding: IAutoMovieMeshSkinCorrectives = {
    network,
    joints: [],
    swings: [],
    turns: [],
    moved: Uint32Array.of(0, 7, 8),
    corners: Uint16Array.from(indices.slice(0, 9)),
    shares: Float32Array.from(
      [1, 0, 0, 100, 200, 300, 0, 0, 65_535],
      (units: number): number => units / 65_535,
    ),
  };
  const stored = storeHumanSkinCorrectives(binding, 9);
  assert.deepEqual(stored.movedBits, Uint8Array.of(129, 1));
  assert.deepEqual(restoreHumanSkinCorrectives(stored, 9), binding);
  for (const moved of [[0, 0, 8], [0, 8, 7], [0, 7, 9]])
    assert.throws(() => storeHumanSkinCorrectives({ ...binding, moved }, 9));
  for (const units of [[0, 0, 0], [1, 0, 65_535]]) {
    const shares = Float32Array.from(binding.shares);
    shares.set(units.map((n: number): number => n / 65_535));
    assert.throws(() => storeHumanSkinCorrectives({ ...binding, shares }, 9));
    stored.cornerShares.set(units);
    assert.throws(() => restoreHumanSkinCorrectives(stored, 9));
  }
});

test("the places of the reflected vertices survive the archive", (): void => {
  const { network, indices } = readHumanBodyCorrectiveTemplate();
  const shares = (units: number[]): Float32Array =>
    Float32Array.from(units, (n: number): number => n / 65_535);
  // The network moves the last vertex through its reflection alone.
  const binding: IAutoMovieMeshSkinCorrectives = {
    network,
    joints: [],
    swings: [],
    turns: [],
    moved: Uint32Array.of(2, 5),
    corners: Uint16Array.from(indices.slice(0, 6)),
    shares: shares([100, 200, 300, 0, 0, 0]),
    reflection: {
      corners: Uint16Array.from(indices.slice(6, 12)),
      shares: shares([0, 0, 0, 1, 2, 3]),
    },
  };
  const stored = storeHumanSkinCorrectives(binding, 6);
  assert.deepEqual(restoreHumanSkinCorrectives(stored, 6), binding);
});

import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { prepareHumanOcclusalHeight } from "./prepareHumanOcclusalHeight";
import { splitHumanMouthLining } from "./splitHumanMouthLining";

test("only the lining below the occlusal plane changes from the head to the jaw", (): void => {
  const mouth: IAutoMovieHumanOralAnatomy = createHumanSkinTubeFace().mouth;
  const x: number = mouth.front;
  const height: number = prepareHumanOcclusalHeight(mouth)(x, 0);
  const point = (rise: number): number[] => [x / 1000, (height + rise) / 1000, 0];
  const boneIndices: number[] = [0, 2, 0, 2, 0, 2];
  const weights: number[] = [1, 0, 1, 0, 1, 0];
  const input = {
    positions: [...point(1), ...point(-1), ...point(-1)],
    coordinates: [0, 0, 0, 0, 0, 0, 1, 0, 0],
    owners: ["mouth.sac", "trunk"],
    mouth,
    head: 0,
    jaw: 1,
    boneIndices,
    weights,
  };
  const split = splitHumanMouthLining(input);
  assert.deepEqual(split.boneIndices, [0, 2, 1, 0, 0, 2]);
  assert.deepEqual(split.weights, [1, 0, 1, 0, 1, 0]);
  const lowered = splitHumanMouthLining({
    ...input,
    mouth: { ...mouth, contact: mouth.contact.map((y: number): number => y - 3) },
  });
  assert.deepEqual(lowered.boneIndices, [0, 2, 0, 2, 0, 2]);
  assert.deepEqual(splitHumanMouthLining(input), split);
  assert.deepEqual(boneIndices, [0, 2, 0, 2, 0, 2]);
  assert.deepEqual(weights, [1, 0, 1, 0, 1, 0]);

  // The floor behind the last molar is shared, the larger share first.
  const teeth = mouth.teeth.filter((t): boolean => t.jaw === "lower" && t.side === "right");
  const back: number = teeth[teeth.length - 1]!.neck[0];
  const { boneIndices: rows, weights: shares } = splitHumanMouthLining({
    positions: [(back - 10) / 1000, (height - 40) / 1000, 0],
    coordinates: [0, 0, 0],
    owners: ["mouth.sac"],
    mouth,
    head: 0,
    jaw: 1,
    boneIndices: [0, 2],
    weights: [1, 0],
  });
  assert.deepEqual(rows, [0, 1]);
  assert.ok(shares[0]! > shares[1]! && shares[1]! > 0);
  assert.ok(Math.abs(shares[0]! + shares[1]! - 1) < 1e-12);
});

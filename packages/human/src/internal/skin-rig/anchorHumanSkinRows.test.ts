import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { anchorHumanSkinRows } from "./anchorHumanSkinRows";
import { prepareHumanOcclusalHeight } from "./prepareHumanOcclusalHeight";
import { splitHumanMouthLining } from "./splitHumanMouthLining";

test("surfaces on the skull and every seam copy of theirs bind to the head", (): void => {
  const owners: string[] = [
    "trunk", "auricle", "nose.mirror", "eyelid", "eye.pocket", "mouth.sac", "forearm",
  ];
  // Vertex 7 belongs to the trunk and is the first copy of an ear's vertex.
  const { boneIndices, weights } = anchorHumanSkinRows({
    owners,
    coordinates: [0, 1, 2, 3, 4, 5, 6, 0, 1].flatMap((owner: number): number[] => [owner, 0, 0]),
    coincident: Int32Array.of(0, 1, 2, 3, 4, 5, 6, 7, 7),
    head: 5,
  });
  const anchored: number[] = [1, 2, 3, 4, 5, 7, 8];
  for (let v: number = 0; v < 9; ++v) {
    const bound: boolean = anchored.includes(v);
    assert.deepEqual(weights.slice(4 * v, 4 * v + 4), [bound ? 1 : 0, 0, 0, 0], `Vertex ${v}`);
    if (bound) assert.equal(boneIndices[4 * v], 5);
  }
});

test("only the lining below the occlusal plane changes from the head to the jaw", (): void => {
  const mouth: IAutoMovieHumanOralAnatomy = createHumanSkinTubeFace().mouth;
  const x: number = mouth.front;
  const height: number = prepareHumanOcclusalHeight(mouth)(x, 0);
  const point = (rise: number): number[] => [x / 1000, (height + rise) / 1000, 0];
  const boneIndices: number[] = [0, 2, 0, 2, 0, 2];
  splitHumanMouthLining({
    positions: [...point(1), ...point(-1), ...point(-1)],
    coordinates: [0, 0, 0, 0, 0, 0, 1, 0, 0],
    owners: ["mouth.sac", "trunk"],
    mouth,
    head: 0,
    jaw: 1,
    boneIndices,
  });
  assert.deepEqual(boneIndices, [0, 2, 1, 2, 0, 2]);
});

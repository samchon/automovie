import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { readHumanFaceRegion } from "./readHumanFaceRegion";

test("the rim wins over height and the lining cannot carry its side to disconnected skin", () => {
  const heights: number[] = [1, 2, 0, -1, 1];
  const calls: number[] = [];
  const region = readHumanFaceRegion({
    positions: heights.flatMap((mm, i) => [0, mm / 1000, i / 1000]),
    indices: [0, 1, 2, 2, 3, 4],
    coordinates: heights.flatMap((_, i) => [i === 2 ? 1 : 0, 0, 0]),
    owners: ["head.mass", "mouth.sac"],
    palette: ["head"], boneIndices: heights.map(() => 0), weights: heights.map(() => 1),
    rimSides: Int8Array.from([-1, 0, 0, 0, 0]),
    lipContact(z) {
      calls.push(z);
      return 0;
    },
    stations: {
      ...createHumanSkinTubeFace().faceLandmarks,
      tragion: [-5, 0, 0], cheilion: [0, 0, 8],
      subnasale: [0, 5, 0], sublabiale: [0, -5, 0],
    },
  });
  assert.deepEqual([...region.lipSides], [-1, -1, 0, 0, 0]);
  assert.deepEqual([...region.lips], [-1, -1, -1, 1]);
  assert.deepEqual(region.lining, [2]);
  assert.deepEqual(calls, [3, 4]);
});

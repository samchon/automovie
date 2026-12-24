import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_REGIONS } from "./HUMAN_SKIN_REGIONS";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinMask } from "./IHumanSkinMask";
import type { IHumanSkinRegion } from "./IHumanSkinRegion";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";
import { weighHumanSkinSites } from "./weighHumanSkinSites";

const SKIN: IHumanSkinAppearanceSkin = {
  bodyMesh: { positions: new Array<number>(12).fill(0), normals: new Array<number>(12).fill(0), indices: [0, 1, 2] },
} as unknown as IHumanSkinAppearanceSkin;

const EMPTY: IHumanSkinMask = { vertices: new Uint32Array(0), weights: new Float32Array(0) };

/** The lining at the first vertex, a palm half over the second and a nail on the third. */
const PARTS: IHumanSkinRegions = {
  lining: Uint32Array.from([0]), vermilion: null, lip: EMPTY, wet: EMPTY, edge: EMPTY,
  palm: { vertices: Uint32Array.from([1]), weights: Float32Array.from([0.5]) },
  nail: { vertices: Uint32Array.from([2]), weights: Float32Array.from([1]) },
  nailPlaces: new Float32Array(4), nailSides: new Float32Array(4), nailRoots: new Float32Array(4),
};

test("no mark centres where a region is clear", (): void => {
  assert.deepEqual([...weighHumanSkinSites(SKIN, PARTS, null).bare], [0, 0.5, 0, 1]);
});

test("a region added as a row clears its own skin", (): void => {
  const elbow: IHumanSkinRegion = {
    name: "elbow", pigment: { melanin: 1.2, haemoglobin: 1 }, layer: 1, hides: false,
    weigh: (): Float32Array => Float32Array.from([0, 0, 0, 0.25]),
  };
  const last = (row: IHumanSkinRegion): number =>
    weighHumanSkinSites(SKIN, PARTS, null, [...HUMAN_SKIN_REGIONS, row]).bare[3]!;
  assert.equal(last({ ...elbow, clear: true }), 0.75);
  assert.equal(last(elbow), 1);
});

import assert from "node:assert/strict";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type { IAutoMovieTerrainRecipe } from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { TERRAIN_SLOPE } from "./TERRAIN_SLOPE";
import { declareEnvironmentTerrain } from "./declareEnvironmentTerrain";

const PARCEL: IAutoMovieTerrainRecipe = {
  size: { width: 40, depth: 40 },
  relief: { kind: "noise", amplitude: 0.4, wavelength: 20 },
  pads: {
    yard: {
      height: 0.2,
      outline: [
        { x: 16, z: 16 },
        { x: 16, z: 24 },
        { x: 24, z: 24 },
        { x: 24, z: 16 },
      ],
    },
  },
  paths: {
    copse: {
      points: [
        { x: 2, z: 34 },
        { x: 38, z: 34 },
      ],
      width: 2,
    },
  },
  trees: { copse: { center: { x: 32, z: 8 }, radius: 5, count: 2 } },
  woods: {
    copse: {
      outline: [
        { x: 2, z: 2 },
        { x: 2, z: 14 },
        { x: 14, z: 14 },
        { x: 14, z: 2 },
      ],
      spacing: 3,
    },
  },
  amenities: { copse: { x: 26, z: 26 } },
};

describe("declareEnvironmentTerrain", (): void => {
  test("compiles a parcel whose path, trees, wood and amenity share one name",(): void => {
    const result = AutoMovieCoreEnvironmentCompiler.compile({
      id: "park",
      seed: 3,
      entries: [
        {
          id: "ground",
          content: requireArchetypeFixture(declareEnvironmentTerrain(PARCEL, 3)),
        },
      ],
    });
    const place = requireArchetypeFixture(result);
    const anchors: string[] = Object.keys(place.anchors);
    for (const id of ["paths/copse/start", "paths/copse/end", "amenities/copse"])
      assert.ok(anchors.includes(`ground/${id}`), anchors.join(", "));
    assert.deepEqual(
      place.runtime.world.instanceSets.map(({ id }) => id),
      ["park/ground/trees/copse", "park/ground/woods/copse"],
    );
  });

  test("takes one in two where the author states no slope, and theirs where they do", (): void => {
    const { pads } = requireArchetypeFixture(
      declareEnvironmentTerrain({
        ...PARCEL,
        pads: {
          first: PARCEL.pads!.yard!,
          second: { ...PARCEL.pads!.yard!, shoulder: 3, slope: 1.5 },
        },
      }),
    );
    assert.deepEqual(
      pads!.map(({ grade }) => grade),
      [
        { shoulder: 1, cut: TERRAIN_SLOPE, fill: TERRAIN_SLOPE },
        { shoulder: 3, cut: 1.5, fill: 1.5 },
      ],
    );
  });

  test("draws the same trees for the same seed", (): void => {
    const plantings = (seed: number): unknown =>
      requireArchetypeFixture(declareEnvironmentTerrain(PARCEL, seed)).plantings;
    assert.deepEqual(plantings(5), plantings(5));
  });
});

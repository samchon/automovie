import { nclose } from "@automovie/config";
import type { IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { largestModelEdge } from "./largestModelEdge";

const YAW = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const UNIT = { x: 1, y: 1, z: 1 };

function model(...parts: Pick<IAutoMovieModelPart, "attachedBone" | "transform">[]): IAutoMovieModel {
  return {
    id: "bar", name: null, origin: "generated", body: null, materials: [], asset: null,
    skeleton: {
      id: "rig",
      bones: [{
        bone: "hips", parent: null, constraint: null,
        rest: { translation: { x: 0, y: 1, z: 0 }, rotation: YAW, scale: UNIT },
      }],
    },
    // A bar of 1 m along x, 0.2 m high.
    parts: parts.map((part, index): IAutoMovieModelPart => ({
      id: String(index), name: null, material: null, ...part,
      geometry: { type: "mesh", mesh: {
        positions: [0, 0, 0, 1, 0.2, 0], normals: null, uvs: null, indices: null, skin: null, targets: [],
      } },
    })),
  };
}

describe("largestModelEdge", (): void => {
  test("measures the parts where their transforms and bones place them", (): void => {
    const double = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 2, y: 1, z: 1 } };
    assert.ok(nclose(largestModelEdge(model({ attachedBone: null, transform: double }))!, 2, 1e-12));
    // The hips turn the second bar along z and lift it by 1 m, so the two reach
    // from the floor to 1.2 m.
    assert.ok(nclose(largestModelEdge(model(
      { attachedBone: null, transform: null }, { attachedBone: "hips", transform: null }))!, 1.2, 1e-12));
  });

  test("has no size for a model without a vertex", (): void => {
    assert.equal(largestModelEdge(model()), null);
  });
});

import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRenderOwnerCost,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureRenderMorphs } from "./measureRenderMorphs";

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("measureRenderMorphs", (): void => {
  test("emits zero rows and zero bytes for models without morph targets", (): void => {
    const model: IAutoMovieModel = {
      id: "bare",
      name: null,
      origin: "generated",
      asset: null,
      materials: [],
      body: null,
      parts: [
        {
          id: "box",
          name: null,
          geometry: {
            type: "mesh",
            mesh: {
              positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
              normals: null,
              uvs: null,
              indices: [0, 1, 2],
              skin: null,
            },
          },
          attachedBone: null,
          material: null,
          transform: null,
        },
      ],
      skeleton: null,
    };
    const rows: IAutoMovieRenderOwnerCost[] = [];
    const result = measureRenderMorphs({
      byId: new Map([[model.id, model]]),
      drawnModels: new Set([model.id]),
      add: (owner, source, metric, cost, kind = "own"): void => {
        rows.push({ owner, source, metric, cost, kind });
      },
    });
    assert.deepEqual(result, { textures: 0, bytes: 0 });
    assert.equal(rows.length, 0);
  });

  test("accounts exact CSR sparse morph texture count and bytes across split regions with optional normals", (): void => {
    // 3 disjoint triangles: tri 0 static (verts 0..2), tri 1 pos-only morph (verts 3..5),
    // tri 2 pos+normal morph (verts 6..8).
    const mesh: IAutoMovieMesh = {
      positions: [
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        2, 0, 0, 3, 0, 0, 2, 1, 0,
        4, 0, 0, 5, 0, 0, 4, 1, 0,
      ],
      normals: null,
      uvs: null,
      indices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
      targets: [
        {
          name: "posOnly",
          indices: new Uint32Array([3, 4]),
          positions: new Float32Array([0, 0, 0.1, 0, 0, 0.2]),
          normals: null,
        },
        {
          name: "withNormal",
          indices: new Uint32Array([6]),
          positions: new Float32Array([0, 0.5, 0]),
          normals: new Float32Array([0.25, 0, 0]),
        },
      ],
      skin: {
        method: "linear",
        joints: ["hips"],
        boneIndices: new Uint16Array(9 * 4),
        weights: Float32Array.from({ length: 9 * 4 }, (_: unknown, i: number): number =>
          i % 4 === 0 ? 1 : 0,
        ),
      },
    };
    const model: IAutoMovieModel = {
      id: "actor",
      name: null,
      origin: "generated",
      asset: null,
      materials: [],
      body: null,
      parts: [
        {
          id: "skin",
          name: null,
          geometry: { type: "mesh", mesh },
          attachedBone: null,
          material: null,
          transform: null,
        },
      ],
      skeleton: {
        id: "rig",
        bones: [{ bone: "hips", parent: null, rest: IDENTITY, constraint: null }],
      },
    };

    const rows: IAutoMovieRenderOwnerCost[] = [];
    const result = measureRenderMorphs({
      byId: new Map([[model.id, model]]),
      drawnModels: new Set([model.id]),
      add: (owner, source, metric, cost, kind = "own"): void => {
        rows.push({ owner, source, metric, cost, kind });
      },
    });

    // Region 1 (3 verts, 2 pos entries, 0 norm entries):
    //   offsets: 4 texels -> 2x2 * 4 B = 16 B
    //   posEntries: 2 texels -> 2x1 * 16 B = 32 B
    //   subtotal = 48 B, 2 textures.
    // Region 2 (3 verts, 1 pos entry, 1 norm entry):
    //   posOffsets: 4 texels -> 2x2 * 4 B = 16 B
    //   posEntries: 1 texel -> 1x1 * 16 B = 16 B
    //   normOffsets: 4 texels -> 2x2 * 4 B = 16 B
    //   normEntries: 1 texel -> 1x1 * 8 B = 8 B
    //   subtotal = 56 B, 4 textures.
    // Static piece 0 adds 0 textures and 0 bytes.
    assert.equal(result.textures, 6);
    assert.equal(result.bytes, 104);
    assert.deepEqual(rows, [
      {
        owner: "model:actor",
        source: 'models["actor"].morphs',
        metric: "textures",
        cost: 6,
        kind: "runtime",
      },
      {
        owner: "model:actor",
        source: 'models["actor"].morphs',
        metric: "textureBytes",
        cost: 104,
        kind: "runtime",
      },
    ]);
  });
});

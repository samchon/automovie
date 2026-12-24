import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRenderOwnerCost,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureRenderGeometryBytes } from "./measureRenderGeometryBytes";
import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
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

  test("reads prepared typed mesh buffers without firing lazy number[] boxing getters (#5148)", (): void => {
    const positions: Float32Array = new Float32Array([
      0, 0, 0, 1, 0, 0, 0, 1, 0,
      2, 0, 0, 3, 0, 0, 2, 1, 0,
    ]);
    const normals: Float32Array = new Float32Array([
      0, 0, 1, 0, 0, 1, 0, 0, 1,
      0, 0, 1, 0, 0, 1, 0, 0, 1,
    ]);
    const uvs: Float32Array = new Float32Array([
      0, 0, 1, 0, 0, 1,
      0, 0, 1, 0, 0, 1,
    ]);
    const colors: Float32Array = new Float32Array(18).fill(1);
    const reliefWeights: Float32Array = new Float32Array(6).fill(0.5);
    const indices: Uint16Array = new Uint16Array([0, 1, 2, 3, 4, 5]);
    const mesh: IAutoMovieMesh = {
      positions: [],
      normals: null,
      uvs: null,
      indices: null,
      targets: [
        {
          name: "lift",
          indices: new Uint32Array([0]),
          positions: new Float32Array([0, 0, 0.25]),
          normals: null,
        },
      ],
      skin: {
        method: "linear",
        joints: ["hips"],
        boneIndices: new Uint16Array(6 * 4),
        weights: Float32Array.from({ length: 6 * 4 }, (_: unknown, i: number): number =>
          i % 4 === 0 ? 1 : 0,
        ),
      },
    };
    let getterCalls: number = 0;
    for (const key of [
      "positions",
      "normals",
      "uvs",
      "colors",
      "reliefWeights",
      "indices",
    ] as const) {
      Object.defineProperty(mesh, key, {
        enumerable: true,
        configurable: true,
        get(): never {
          ++getterCalls;
          throw new Error(`Lazy getter "${key}" must not fire when prepared typed buffers exist.`);
        },
      });
    }
    Object.defineProperty(mesh, Symbol.for("automovie.preparedMeshBuffers"), {
      value: { positions, normals, uvs, colors, reliefWeights, indices },
      enumerable: false,
      configurable: true,
    });
    const model: IAutoMovieModel = {
      id: "typed-actor",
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

    const morphResult = measureRenderMorphs({
      byId: new Map([[model.id, model]]),
      drawnModels: new Set([model.id]),
      add: (): void => {},
    });
    const modelCost = AutoMovieGeometryRenderInventoryOperations.measureRenderModel(model, "hero");
    const geometryBytes: number = measureRenderGeometryBytes({
      base: 0,
      byId: new Map([[model.id, model]]),
      drawnModels: new Set([model.id]),
      flattenedModels: new Set([model.id]),
      costs: new Map([[model.id, modelCost]]),
      add: (): void => {},
    });

    assert.equal(getterCalls, 0);
    assert.equal(morphResult.textures, 2);
    assert.equal(morphResult.bytes, 32);
    assert.equal(modelCost.vertices, 6);
    assert.equal(modelCost.triangles, 2);
    assert.ok(geometryBytes > 0);
  });

  test("accounts non-indexed CSR expansion on worn morphed meshes and prices any number of targets on one piece", (): void => {
    // Two triangles sharing vertices 0 and 1 (4 unique verts -> 6 non-indexed corners).
    // Vertex 0 appears twice in indices -> its target entry expands to 2 CSR entries.
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
      normals: null,
      uvs: null,
      indices: [0, 1, 2, 0, 3, 1],
      targets: [
        {
          name: "shift",
          indices: new Uint32Array([0, 2]),
          positions: new Float32Array([0, 0, 0.1, 0, 0, 0.2]),
          normals: null,
        },
      ],
      skin: null,
    };
    const model: IAutoMovieModel = {
      id: "worn-morphed",
      name: null,
      origin: "generated",
      asset: null,
      materials: [
        {
          id: "worn-mat",
          name: "worn-mat",
          baseColor: { r: 0.6, g: 0.6, b: 0.6, a: 1, hex: null },
          metallic: 0.1,
          roughness: 0.5,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
          wear: {
            seed: 1,
            angle: 30,
            layers: [{
              at: "convex",
              color: { r: 0.9, g: 0.9, b: 0.9, a: null, hex: null },
              roughness: 0.8,
              width: 0.05,
              amount: 0.4,
            }],
          },
        },
      ],
      body: null,
      parts: [
        {
          id: "panel",
          name: null,
          geometry: { type: "mesh", mesh },
          attachedBone: null,
          material: "worn-mat",
          transform: null,
        },
      ],
      skeleton: null,
    };

    const result = measureRenderMorphs({
      byId: new Map([[model.id, model]]),
      drawnModels: new Set([model.id]),
      add: (): void => {},
    });
    // Non-indexed corners = 6 -> offsetTexels = 7 -> 3x3 = 9 texels * 4 B = 36 B.
    // Vertex 0 used 2 times + vertex 2 used 1 time = 3 posEntries -> 2x2 = 4 texels * 16 B = 64 B.
    assert.deepEqual(result, { textures: 2, bytes: 100 });

    // The number of targets that meet on one piece has no limit.
    const manyMesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: null,
      uvs: null,
      indices: [0, 1, 2],
      targets: Array.from({ length: 257 }, (_: unknown, t: number) => ({
        name: `t${t}`,
        indices: [0],
        positions: [0, 0.001, 0],
        normals: null,
      })),
      skin: null,
    };
    const manyModel: IAutoMovieModel = {
      ...model,
      id: "many-targets",
      materials: [],
      parts: [
        {
          id: "panel",
          name: null,
          geometry: { type: "mesh", mesh: manyMesh },
          attachedBone: null,
          material: null,
          transform: null,
        },
      ],
    };
    // Three vertices and the end = 4 offsets -> 2x2 = 4 texels * 4 B = 16 B.
    // 257 position entries -> 17x16 = 272 texels * 16 B = 4352 B.
    assert.deepEqual(
      measureRenderMorphs({
        byId: new Map([[manyModel.id, manyModel]]),
        drawnModels: new Set([manyModel.id]),
        add: (): void => {},
      }),
      { textures: 2, bytes: 4368 },
    );
  });

  test("keeps a 60k-vertex sparse-morph master-LOD workload well below the 15 MiB VRAM budget", (): void => {
    const vertexCount: number = 60000;
    const positions: Float32Array = new Float32Array(vertexCount * 3);
    // 93 sparse facial targets (~500 verts each, 12 with normal deltas) + 20 body correctives (~800 verts each).
    const targets: IAutoMovieMesh["targets"] = [];
    for (let t: number = 0; t < 93; ++t) {
      const indices: Uint32Array = new Uint32Array(500);
      const pos: Float32Array = new Float32Array(500 * 3);
      for (let k: number = 0; k < 500; ++k) {
        indices[k] = (t * 41 + k) % 12000;
        pos[3 * k + 1] = 0.002;
      }
      targets.push({
        name: `face_${t}`,
        indices,
        positions: pos,
        normals: t < 12 ? pos : null,
      });
    }
    for (let t: number = 0; t < 20; ++t) {
      const indices: Uint32Array = new Uint32Array(800);
      const pos: Float32Array = new Float32Array(800 * 3);
      for (let k: number = 0; k < 800; ++k) {
        indices[k] = 15000 + t * 2000 + k;
        pos[3 * k] = 0.003;
      }
      targets.push({
        name: `corr_${t}`,
        indices,
        positions: pos,
        normals: null,
      });
    }
    const mesh: IAutoMovieMesh = {
      positions: [],
      normals: null,
      uvs: null,
      indices: null,
      targets,
      skin: null,
    };
    Object.defineProperty(mesh, Symbol.for("automovie.preparedMeshBuffers"), {
      value: { positions },
      enumerable: false,
      configurable: true,
    });
    const model: IAutoMovieModel = {
      id: "lod-60k",
      name: null,
      origin: "generated",
      asset: null,
      materials: [],
      body: null,
      parts: [
        {
          id: "body",
          name: null,
          geometry: { type: "mesh", mesh },
          attachedBone: null,
          material: null,
          transform: null,
        },
      ],
      skeleton: null,
    };
    const result = measureRenderMorphs({
      byId: new Map([[model.id, model]]),
      drawnModels: new Set([model.id]),
      add: (): void => {},
    });
    assert.ok(
      result.bytes <= 15 * 1024 * 1024,
      `expected sparse morph VRAM <= 15 MiB, got ${result.bytes} bytes`,
    );
  });
});

import { AutoMovieGeometryIndexBytes } from "../../render/AutoMovieGeometryIndexBytes";
import { AutoMovieGeometryNormalBytes } from "../../render/AutoMovieGeometryNormalBytes";
import { AutoMovieGeometryPositionBytes } from "../../render/AutoMovieGeometryPositionBytes";
import { AutoMovieGeometrySkinBytes } from "../../render/AutoMovieGeometrySkinBytes";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieSkinRig,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureRenderModel } from "./measureRenderModel";

const IDENTITY: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

/** A rig of one link, which carries the whole skin. */
const RIG: IAutoMovieSkinRig = {
  rig: {
    type: "rig", id: "rig", location: { file: "rig.ts", line: 1, column: 1 }, joints: [],
    links: [{ id: "chassis", mass: null, solids: [] }],
  },
  root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

function makeModel(
  id: string,
  mesh: IAutoMovieMesh,
  material?: IAutoMovieModel["materials"][number],
): IAutoMovieModel {
  return {
    id,
    name: null,
    origin: "generated",
    asset: null,
    materials: material === undefined ? [] : [material],
    body: null,
    parts: [
      {
        id: "part",
        name: null,
        geometry: { type: "mesh", mesh },
        attachedBone: null,
        material: material?.id ?? null,
        transform: null,
      },
    ],
    ...(mesh.skin && !mesh.skin.binds && { rig: RIG }),
  };
}

describe("measureRenderModel", (): void => {
  test("accounts influences beyond four in a texture, a skin over parts at 24 B/vertex, and exact Uint16 vs Uint32 index width", (): void => {
    const mesh8: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      indices: new Uint16Array([0, 1, 2]),
      skin: {
        method: "dual-quaternion",
        influences: 8,
        joints: ["chassis"],
        boneIndices: new Uint16Array(3 * 8),
        weights: Float32Array.from({ length: 3 * 8 }, (_: unknown, i: number): number =>
          i % 8 < 5 ? 0.2 : 0,
        ),
      },
    };
    const cost8 = measureRenderModel(makeModel("skin8", mesh8), "hero");
    // 3 verts * (12 pos + 12 norm + 24 skin + 8 range) + 2 * 1 texels of 16 B for 3 pairs + 3 * 2 B Uint16 indices.
    assert.equal(
      cost8.geometryBytes,
      3 * (AutoMovieGeometryPositionBytes + AutoMovieGeometryNormalBytes + AutoMovieGeometrySkinBytes + 8) +
        2 * 16 +
        3 * Uint16Array.BYTES_PER_ELEMENT,
    );

    const meshPartSkin: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: null,
      uvs: null,
      indices: new Uint32Array([0, 1, 2]),
      skin: {
        joints: ["part"],
        binds: [IDENTITY],
        boneIndices: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      },
    };
    const costPartSkin = measureRenderModel(makeModel("part-skin", meshPartSkin), "hero");
    // 3 verts * (12 pos + 24 skin) + 3 * 4 B Uint32 indices = 108 + 12 = 120 B.
    assert.equal(
      costPartSkin.geometryBytes,
      3 * (AutoMovieGeometryPositionBytes + AutoMovieGeometrySkinBytes) +
        3 * AutoMovieGeometryIndexBytes,
    );

    // The same mesh without indices and with five weights at its first vertex: 8 B of range a
    // vertex and one texel for the fifth. All five weights change in its one face: another 8 B a
    // vertex and 4 * 4 texels for the 15 slopes.
    const wide: IAutoMovieMesh = {
      ...meshPartSkin,
      indices: null,
      skin: {
        joints: ["a", "b", "c", "d", "e"], binds: Array.from({ length: 5 }, () => IDENTITY), influences: 5,
        boneIndices: [0, 1, 2, 3, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        weights: [0.2, 0.2, 0.2, 0.2, 0.2, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0],
      },
    };
    assert.equal(
      measureRenderModel(makeModel("wide", wide), "hero").geometryBytes,
      3 * (AutoMovieGeometryPositionBytes + AutoMovieGeometrySkinBytes + 8 + 8) + 16 + 16 * 16,
    );

    // Large (> 65535 vertices) plain number[] indices upload as Uint32 (4 B/index).
    const largeVerts: number = 65536;
    const largeMesh: IAutoMovieMesh = {
      positions: new Float32Array(largeVerts * 3),
      normals: null,
      uvs: null,
      indices: [0, 1, 65535],
      skin: null,
    };
    const costLarge = measureRenderModel(makeModel("large-idx", largeMesh), "hero");
    assert.equal(
      costLarge.geometryBytes,
      largeVerts * AutoMovieGeometryPositionBytes + 3 * AutoMovieGeometryIndexBytes,
    );
  });

  test("accounts non-indexed corner expansion and wearList bytes on worn materials", (): void => {
    // 4 unique vertices, 2 triangles (6 corners): toNonIndexed expands VBO to 6 corners with 0 index bytes + 8 B/corner wearList.
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      indices: [0, 1, 2, 0, 3, 1],
      skin: null,
    };
    const costWorn = measureRenderModel(
      makeModel("worn-panel", mesh, {
        id: "worn-mat",
        name: "worn-mat",
        baseColor: { r: 0.7, g: 0.7, b: 0.7, a: 1, hex: null },
        metallic: 0.2,
        roughness: 0.5,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
        wear: {
          seed: 3,
          angle: 30,
          layers: [{
            at: "convex",
            color: { r: 0.9, g: 0.9, b: 0.9, a: null, hex: null },
            roughness: 0.85,
            width: 0.05,
            amount: 0.5,
          }],
        },
      }),
      "hero",
    );
    assert.equal(costWorn.vertices, 4);
    assert.equal(costWorn.triangles, 2);
    // 6 corners * (12 pos + 12 norm + 8 wearList) + 0 index bytes = 192 B.
    assert.equal(
      costWorn.geometryBytes,
      6 * (AutoMovieGeometryPositionBytes + AutoMovieGeometryNormalBytes + 8),
    );
  });
});

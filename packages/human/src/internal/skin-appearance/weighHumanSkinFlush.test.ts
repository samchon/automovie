import type { IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinMask } from "./IHumanSkinMask";
import type { IHumanSkinSurface } from "./IHumanSkinSurface";
import { weighHumanSkinFlush } from "./weighHumanSkinFlush";

const FACE: IHumanFaceLandmarks = {
  axis: 0, radius: 0.09, eye: [32, 1660], eyeOuter: [47, 1660], eyeRadius: [15, 6], browPeak: [32, 1678],
  noseRoot: [0, 1662], noseWing: [17, 1637], mouthCorner: [25, 1600], chin: [0, 1572], foreheadTop: 1725,
  noseBase: 1622, upperLipBorder: 1608, lowerLipBorder: 1590, mouthLine: 1600, menton: 1555,
};

function emptyMask(count: number): IHumanSkinMask {
  return { vertices: new Uint32Array(0), weights: new Float32Array(count), triangles: new Uint8Array(0) };
}

test("weighHumanSkinFlush reads only nearby nail vertices via the 2.8 mm grid and skips distant nails", (): void => {
  // 20 fingertip skin vertices around (0.30, 0.85, 0.10), 1 nearby nail vertex 1 mm away,
  // and 100 distant toenail vertices 0.85 m below.
  const fingerCount: number = 20;
  const nearNailIndex: number = fingerCount;
  const farNailCount: number = 100;
  const vertexCount: number = fingerCount + 1 + farNailCount;
  const rawPositions: Float64Array = new Float64Array(3 * vertexCount);
  const normals: Float32Array = new Float32Array(3 * vertexCount);
  const coordinates: Float64Array = new Float64Array(3 * vertexCount);
  for (let i: number = 0; i < fingerCount; ++i) {
    rawPositions[3 * i] = 0.3 + 0.0002 * i;
    rawPositions[3 * i + 1] = 0.85;
    rawPositions[3 * i + 2] = 0.1;
    normals[3 * i + 1] = 1;
  }
  rawPositions[3 * nearNailIndex] = 0.301;
  rawPositions[3 * nearNailIndex + 1] = 0.85;
  rawPositions[3 * nearNailIndex + 2] = 0.1;
  normals[3 * nearNailIndex + 1] = 1;
  const nailVertices: Uint32Array = new Uint32Array(1 + farNailCount);
  nailVertices[0] = nearNailIndex;
  for (let i: number = 0; i < farNailCount; ++i) {
    const v: number = nearNailIndex + 1 + i;
    nailVertices[1 + i] = v;
    rawPositions[3 * v] = 0.05 + 0.0005 * i;
    rawPositions[3 * v + 1] = 0.02;
    rawPositions[3 * v + 2] = 0.1;
    normals[3 * v + 1] = 1;
  }

  let farNailCoordReads: number = 0;
  const farStart: number = 3 * (nearNailIndex + 1);
  const positions: ArrayLike<number> = new Proxy(rawPositions, {
    get(target: Float64Array, key: string | symbol): unknown {
      if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= farStart) ++farNailCoordReads;
      return Reflect.get(target, key) as unknown;
    },
  });

  const restBones: readonly IAutoMovieResolvedBone[] = [{
    bone: "rightIndexDistal",
    worldPosition: { x: 0.3, y: 0.85, z: 0.1 },
    worldQuaternion: { x: 0, y: 0, z: 0, w: 1 },
    localPosition: { x: 0, y: 0, z: 0 },
    localQuaternion: { x: 0, y: 0, z: 0, w: 1 },
  }] as unknown as readonly IAutoMovieResolvedBone[];

  const skin: IHumanSkinAppearanceSkin = {
    bodyMesh: {
      positions: rawPositions,
      normals,
      indices: [0, 1, 2],
      uvs: null,
      skin: {
        joints: ["rightIndexDistal"],
        influences: 1,
        boneIndices: new Uint16Array(vertexCount),
        weights: new Float32Array(vertexCount).fill(1),
      },
    },
    coordinates,
    owners: ["hand.right"],
    eyeMeshes: [],
    restBones,
    revision: 1,
    stationSpans: [],
    mouth: { lower: 0, upper: 0, vermilion: 0 },
    model: { materials: {} },
  } as unknown as IHumanSkinAppearanceSkin;

  const surface: IHumanSkinSurface = {
    skin,
    positions,
    normals,
    indices: [0, 1, 2],
    parts: {
      lining: new Uint32Array(0),
      vermilion: null,
      lip: emptyMask(vertexCount),
      wet: emptyMask(vertexCount),
      palm: emptyMask(vertexCount),
      nail: { vertices: nailVertices, weights: new Float32Array(vertexCount), triangles: new Uint8Array(0) },
      edge: emptyMask(vertexCount),
      nailPlaces: new Float32Array(vertexCount),
      nailSides: new Float32Array(vertexCount),
      nailRoots: new Float32Array(vertexCount),
    },
    face: FACE,
    seed: 1,
  };

  const flush: Float32Array | null = weighHumanSkinFlush(surface);
  assert.ok(flush !== null);
  // Vertex 0 is 1 mm from the near nail (inside 0.6..2.8 mm fold reach), so its nail-fold flush exceeds the bare joint flush.
  assert.ok(flush[0]! > 0.5, `expected strong nail-fold flush near nail, got ${flush[0]}`);
  // Distant toenail coordinates are read only once during grid binning + once per vertex in the main loop (6 reads/vertex max),
  // NEVER scanned by the 20 finger vertices (which would add 20 * 100 * 3 = 6000 extra reads).
  assert.ok(
    farNailCoordReads <= 12 * farNailCount,
    `expected O(1) reads per distant nail vertex, got ${farNailCoordReads} for ${farNailCount} distant nails`,
  );
});

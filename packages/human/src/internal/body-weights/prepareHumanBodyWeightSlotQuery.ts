import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { prepareHumanTongueLiningQuery } from "../skin-rig/prepareHumanTongueLiningQuery";
import type { IHumanThinPlateSpline } from "../thin-plate-spline/IHumanThinPlateSpline";
import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";
import { decodeHumanBodyWeightSource } from "./decodeHumanBodyWeightSource";

/**
 * Register the template's surface by homologous rest joints and match points
 * against it.
 *
 * The match is `find_matches_closest_surface` of the skin weight transfer of
 * Abdrashitov et al. 2023 (rin-23/RobustSkinWeightsTransferCode a60263c,
 * `src/utils.py`, MIT). The closest point of the surface interpolates its
 * triangle's three corners by barycentric coordinates, both their weights and
 * their area-weighted normals. The match holds within `limit` of the point
 * and within the paper's 35 degrees of its normal.
 *
 * @param source The template's packed surface, weights and landmarks.
 * @param target Rest joints in the point's frame, metres.
 * @param limit Largest accepted distance, metres.
 * @returns A query that writes the interpolated row by source slot, and
 *   returns false and an empty row where no match holds.
 */
export function prepareHumanBodyWeightSlotQuery(
  source: IHumanBodyWeightSource,
  target: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple>,
  limit: number,
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
): (
  point: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  scratch: IHumanBodyWeightSlotScratch,
) => boolean {
  const t0: number = onSubStage === undefined ? 0 : performance.now();
  const from: AutoMovieVector3Tuple[] = [];
  const to: AutoMovieVector3Tuple[] = [];
  for (const bone of source.palette) {
    // Helpers have no landmark of their own.
    const origin: AutoMovieVector3Tuple | undefined =
      source.landmarks[bone as AutoMovieHumanoidBone];
    const image: AutoMovieVector3Tuple | undefined = target.get(bone);
    if (origin === undefined || image === undefined) continue;
    from.push(origin);
    to.push(image);
  }
  const spline: IHumanThinPlateSpline = prepareHumanThinPlateSpline(from, to);
  const {
    positions: original,
    indices,
    starts,
    slots,
    weights,
  } = decodeHumanBodyWeightSource(source);
  const positions: Float64Array = new Float64Array(original.length);
  const src: AutoMovieVector3Tuple = [0, 0, 0];
  const mapped: number[] = [];
  for (let i: number = 0; i < original.length; i += 3) {
    src[0] = original[i]!;
    src[1] = original[i + 1]!;
    src[2] = original[i + 2]!;
    spline.map(src, mapped);
    positions[i] = mapped[0]!;
    positions[i + 1] = mapped[1]!;
    positions[i + 2] = mapped[2]!;
  }
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "bodyTransfer",
      subStage: "tpsAndDecode",
      milliseconds: performance.now() - t0,
      counts: {
        landmarks: from.length,
        donorVertices: original.length / 3,
        donorTriangles: indices.length / 3,
      },
    });
  }
  const tMesh: number = onSubStage === undefined ? 0 : performance.now();
  // Unit vertex normals weighted by area, as libigl's `per_vertex_normals`
  // gives by default.
  const normals: Float64Array = new Float64Array(positions.length);
  for (let index: number = 0; index + 2 < indices.length; index += 3) {
    const a: number = indices[index]! * 3;
    const b: number = indices[index + 1]! * 3;
    const c: number = indices[index + 2]! * 3;
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    for (const at of [a, b, c]) {
      normals[at] = normals[at]! + nx;
      normals[at + 1] = normals[at + 1]! + ny;
      normals[at + 2] = normals[at + 2]! + nz;
    }
  }
  for (let i: number = 0; i < normals.length; i += 3) {
    const length: number = Math.hypot(
      normals[i]!,
      normals[i + 1]!,
      normals[i + 2]!,
    );
    if (length === 0) continue;
    normals[i] = normals[i]! / length;
    normals[i + 1] = normals[i + 1]! / length;
    normals[i + 2] = normals[i + 2]! / length;
  }
  const surface: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
    positions,
    indices,
    { key: source, restPositions: original },
  );
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "bodyTransfer",
      subStage: "signedMeshBuild",
      milliseconds: performance.now() - tMesh,
      counts: {
        donorVertices: positions.length / 3,
        donorTriangles: indices.length / 3,
      },
    });
  }
  const cosine: number = Math.cos((35 * Math.PI) / 180);
  const nearest: IHumanTongueLiningQuery.INearest = {
    triangle: 0,
    point: new Float64Array(3),
  };
  const corners: Int32Array = new Int32Array(3);
  const shares: Float64Array = new Float64Array(3);
  return (
    point: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
    scratch: IHumanBodyWeightSlotScratch,
  ): boolean => {
    const values: Float64Array = scratch.values;
    const used: Int32Array = scratch.used;
    for (let i: number = 0; i < scratch.count; ++i) values[used[i]!] = 0;
    scratch.count = 0;
    const distance: number = surface.queryWithin(
      point[0],
      point[1],
      point[2],
      limit,
      undefined,
      nearest,
    );
    if (distance > limit) return false;
    for (let k: number = 0; k < 3; ++k)
      corners[k] = indices[3 * nearest.triangle + k]!;
    shareTriangle(positions, corners, nearest.point, shares);
    let nx: number = 0;
    let ny: number = 0;
    let nz: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const i: number = 3 * corners[k]!;
      nx += shares[k]! * normals[i]!;
      ny += shares[k]! * normals[i + 1]!;
      nz += shares[k]! * normals[i + 2]!;
    }
    const dot: number = nx * normal[0] + ny * normal[1] + nz * normal[2];
    // Without a direction on either side the dot product is zero.
    if (dot < cosine * Math.hypot(nx, ny, nz) * Math.hypot(...normal) || dot <= 0)
      return false;
    let count: number = 0;
    for (let k: number = 0; k < 3; ++k) {
      const share: number = shares[k]!;
      if (share === 0) continue;
      const end: number = starts[corners[k]! + 1]!;
      for (let i: number = starts[corners[k]!]!; i < end; ++i) {
        const slot: number = slots[i]!;
        if (values[slot] === 0) used[count++] = slot;
        values[slot] = values[slot]! + share * weights[i]!;
      }
    }
    scratch.count = count;
    return true;
  };
}

/**
 * Barycentric coordinates of a triangle's point, by the two edge products of
 * libigl's `barycentric_coordinates`. The point lies on the triangle, so a
 * coordinate below zero is round-off and reads zero.
 */
function shareTriangle(
  positions: Float64Array,
  corners: Int32Array,
  point: Float64Array,
  shares: Float64Array,
): void {
  const a: number = 3 * corners[0]!;
  const b: number = 3 * corners[1]!;
  const c: number = 3 * corners[2]!;
  let d00: number = 0;
  let d01: number = 0;
  let d11: number = 0;
  let d20: number = 0;
  let d21: number = 0;
  for (let k: number = 0; k < 3; ++k) {
    const origin: number = positions[a + k]!;
    const v0: number = positions[b + k]! - origin;
    const v1: number = positions[c + k]! - origin;
    const v2: number = point[k]! - origin;
    d00 += v0 * v0;
    d01 += v0 * v1;
    d11 += v1 * v1;
    d20 += v2 * v0;
    d21 += v2 * v1;
  }
  const scale: number = 1 / (d00 * d11 - d01 * d01);
  const second: number = Math.max(0, (d11 * d20 - d01 * d21) * scale);
  const third: number = Math.max(0, (d00 * d21 - d01 * d20) * scale);
  shares[0] = Math.max(0, 1 - second - third);
  shares[1] = second;
  shares[2] = third;
}

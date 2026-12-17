import { AutoMovieCoreMath } from "@automovie/core";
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
import { prepareHumanBodyWeightSampleKernel } from "./prepareHumanBodyWeightSampleKernel";

/**
 * Register the template body weight surface by homologous rest joints and query
 * its Wendland C2 donor rows directly into a flat source-slot scratch buffer
 * without per-vertex `Map` allocations.
 *
 * Uses the exact same thin-plate spline, trust thresholds (5% diagonal and
 * 35 degrees, Abdrashitov et al. 2023 section 3.1) and hemisphere normal
 * affinity (Sun et al. 2007 equation 8) as `prepareHumanBodyWeightQuery`.
 */
export function prepareHumanBodyWeightSlotQuery(
  source: IHumanBodyWeightSource,
  target: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple>,
  diagonal: number,
  excludedSlot: number = -1,
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
  queryCounts?: { signedMeshCalls: number; kdSampleCalls: number },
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
  // Area-weighted unit vertex normals directly into Float64Array, matching
  // AutoMovieCoreGeometry.meshOf bit-for-bit with zero per-triangle/per-vertex
  // JS array or object allocations.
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
    normals[a] = normals[a]! + nx;
    normals[a + 1] = normals[a + 1]! + ny;
    normals[a + 2] = normals[a + 2]! + nz;
    normals[b] = normals[b]! + nx;
    normals[b + 1] = normals[b + 1]! + ny;
    normals[b + 2] = normals[b + 2]! + nz;
    normals[c] = normals[c]! + nx;
    normals[c + 1] = normals[c + 1]! + ny;
    normals[c + 2] = normals[c + 2]! + nz;
  }
  const HIGH_SCALE: number = AutoMovieCoreMath.pow(2, 511);
  const LOW_SCALE: number = AutoMovieCoreMath.pow(2, -511);
  for (let index: number = 0; index < normals.length; index += 3) {
    let nx: number = normals[index]!;
    let ny: number = normals[index + 1]!;
    let nz: number = normals[index + 2]!;
    const largest: number = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz));
    if (largest > 0 && (largest < LOW_SCALE || largest > HIGH_SCALE)) {
      nx /= largest;
      ny /= largest;
      nz /= largest;
    }
    const len: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (len === 0) {
      normals[index] = 0;
      normals[index + 1] = 0;
      normals[index + 2] = 0;
    } else {
      const inv: number = 1 / len;
      normals[index] = nx * inv;
      normals[index + 1] = ny * inv;
      normals[index + 2] = nz * inv;
    }
  }
  const surfaceQuery: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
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
  function affinity(vertex: number, normal: AutoMovieVector3Tuple): number {
    const i: number = 3 * vertex;
    const dot: number =
      normals[i]! * normal[0] +
      normals[i + 1]! * normal[1] +
      normals[i + 2]! * normal[2];
    return dot > 0 ? dot * dot : 0;
  }
  const limit: number = 0.05 * diagonal;
  const cosine: number = Math.cos((35 * Math.PI) / 180);
  function add(
    scratch: IHumanBodyWeightSlotScratch,
    vertex: number,
    share: number,
  ): void {
    const values: Float64Array = scratch.values;
    const used: Int32Array = scratch.used;
    let count: number = scratch.count;
    const end: number = starts[vertex + 1]!;
    for (let k: number = starts[vertex]!; k < end; ++k) {
      const slot: number = slots[k]!;
      if (slot === excludedSlot) continue;
      if (values[slot] === 0) used[count++] = slot;
      values[slot] = values[slot]! + share * weights[k]!;
    }
    scratch.count = count;
  }
  const tKd: number = onSubStage === undefined ? 0 : performance.now();
  const sample: (
    point: AutoMovieVector3Tuple,
    row: IHumanBodyWeightSlotScratch,
    normal: AutoMovieVector3Tuple,
  ) => void = prepareHumanBodyWeightSampleKernel<IHumanBodyWeightSlotScratch>(
    positions,
    add,
    affinity,
  );
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "bodyTransfer",
      subStage: "kdTreeBuild",
      milliseconds: performance.now() - tKd,
      counts: {
        donorVertices: positions.length / 3,
      },
    });
  }
  const hitNormal: Float64Array = new Float64Array(3);
  return (
    point: AutoMovieVector3Tuple,
    normal: AutoMovieVector3Tuple,
    scratch: IHumanBodyWeightSlotScratch,
  ): boolean => {
    const values: Float64Array = scratch.values;
    const used: Int32Array = scratch.used;
    for (let i: number = 0; i < scratch.count; ++i) values[used[i]!] = 0;
    scratch.count = 0;
    if (queryCounts !== undefined) queryCounts.signedMeshCalls += 1;
    const distance: number = surfaceQuery.queryWithin(
      point[0],
      point[1],
      point[2],
      limit,
      hitNormal,
    );
    if (
      distance > limit ||
      hitNormal[0]! * normal[0] +
        hitNormal[1]! * normal[1] +
        hitNormal[2]! * normal[2] <
        cosine
    )
      return false;
    if (queryCounts !== undefined) queryCounts.kdSampleCalls += 1;
    sample(point, scratch, normal);
    return scratch.count > 0;
  };
}

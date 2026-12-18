import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import type { IHumanBodyTemplateRegistration } from "./IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import type { IHumanBodyWeightTemplate } from "./IHumanBodyWeightTemplate";
import { shareHumanTemplateTriangle } from "./shareHumanTemplateTriangle";

/**
 * Match points against a registered template's surface.
 *
 * The match is `find_matches_closest_surface` of the skin weight transfer of
 * Abdrashitov et al. 2023 (rin-23/RobustSkinWeightsTransferCode a60263c,
 * `src/utils.py`, MIT). The closest point of the surface interpolates its
 * triangle's three corners by barycentric coordinates, both their weights and
 * their area-weighted normals. The match holds within `limit` of the point
 * and within the paper's 35 degrees of its normal.
 *
 * @param registration The registered template.
 * @param limit Largest accepted distance, metres.
 * @returns A query that writes the interpolated row by source slot, and
 *   returns false and an empty row where no match holds.
 */
export function prepareHumanBodyWeightSlotQuery(
  { template, positions, surface }: IHumanBodyTemplateRegistration,
  limit: number,
): (
  point: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  scratch: IHumanBodyWeightSlotScratch,
) => boolean {
  const { indices, starts, slots, weights }: IHumanBodyWeightTemplate = template;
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
    shareHumanTemplateTriangle(positions, corners, nearest.point, shares);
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

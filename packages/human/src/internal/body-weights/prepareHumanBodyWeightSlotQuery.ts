import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { HUMAN_BODY_MATCH_COSINE } from "./HUMAN_BODY_MATCH_COSINE";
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
 * and within the shared body transfer angle of its normal.
 *
 * @param registration The registered template.
 * @param limit Largest accepted distance, metres.
 * @returns A query that writes the interpolated row by source slot, and
 *   returns false and an empty row where no match holds.
 */
export function prepareHumanBodyWeightSlotQuery(
  { template, positions, normals, surface }: IHumanBodyTemplateRegistration,
  limit: number,
): (
  point: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  scratch: IHumanBodyWeightSlotScratch,
  record?: {
    readonly vertex: number;
    readonly triangles: Int32Array;
    readonly points: Float64Array;
    readonly distances: Float64Array;
  },
) => boolean {
  const { indices, starts, slots, weights }: IHumanBodyWeightTemplate = template;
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
    record?: {
      readonly vertex: number;
      readonly triangles: Int32Array;
      readonly points: Float64Array;
      readonly distances: Float64Array;
    },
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
    if (record !== undefined) {
      const v: number = record.vertex;
      record.triangles[v] = nearest.triangle;
      record.distances[v] = distance;
      const o: number = 3 * v;
      record.points[o] = nearest.point[0]!;
      record.points[o + 1] = nearest.point[1]!;
      record.points[o + 2] = nearest.point[2]!;
    }
    const tOff: number = 3 * nearest.triangle;
    const c0: number = indices[tOff]!;
    const c1: number = indices[tOff + 1]!;
    const c2: number = indices[tOff + 2]!;
    corners[0] = c0;
    corners[1] = c1;
    corners[2] = c2;
    shareHumanTemplateTriangle(positions, corners, nearest.point, shares);
    const s0: number = shares[0]!;
    const s1: number = shares[1]!;
    const s2: number = shares[2]!;
    const i0: number = 3 * c0;
    const i1: number = 3 * c1;
    const i2: number = 3 * c2;
    const nx: number =
      s0 * normals[i0]! + s1 * normals[i1]! + s2 * normals[i2]!;
    const ny: number =
      s0 * normals[i0 + 1]! + s1 * normals[i1 + 1]! + s2 * normals[i2 + 1]!;
    const nz: number =
      s0 * normals[i0 + 2]! + s1 * normals[i1 + 2]! + s2 * normals[i2 + 2]!;
    const n0: number = normal[0];
    const n1: number = normal[1];
    const n2: number = normal[2];
    const dot: number = nx * n0 + ny * n1 + nz * n2;
    // Without a direction on either side the dot product is zero.
    if (
      dot <
        HUMAN_BODY_MATCH_COSINE *
          Math.hypot(nx, ny, nz) *
          Math.hypot(n0, n1, n2) ||
      dot <= 0
    )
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

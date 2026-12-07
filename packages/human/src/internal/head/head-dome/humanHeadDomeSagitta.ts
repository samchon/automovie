import type { IAutoMovieHumanHeadDome } from "@automovie/interface";

import { humanHeadDomeHostRadius } from "../head-dome-host/humanHeadDomeHostRadius";

/**
 * The depth a curved host falls away by under the footprint's longest half
 * extent: `e^2 / (2 R)`.
 *
 * @param dome The dome.
 * @returns Depth, mm.
 * @evidence contracts/common.md#principled-implementation Uses e^2/(2R) as the declared host embedding estimate, with the longest footprint extent and optional host radius; it is not a certified whole-footprint curvature bound.
 * @evidence contracts/common.md#clear-and-simple-design Keeps the embedding estimate in its shared cap owner.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Reads no mesh, person target or join result; absent host radius uses the documented footprint scale.
 * @evidence contracts/common.md#meaningful-documentation Gives the estimate, units, default radius and limitation.
 * @evidence contracts/performance.md#efficient-algorithms The four-extent maximum and numeric/default-radius branch take constant work. IHost delegates to prepared scalar lookups plus fixed-size native phase/curvature work; query storage is fixed and no original source is admitted here.
 * @evidence contracts/performance.md#reuse-equivalent-work Reads one radius from the supplied prepared host datum and uses it once; the parent is not readmitted.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one scalar and retains no temporary native geometry or borrowed source.
 */
export function humanHeadDomeSagitta(dome: IAutoMovieHumanHeadDome.IDome): number {
  const e: number = Math.max(...dome.extents);
  const R: number =
    typeof dome.host === "object"
      ? humanHeadDomeHostRadius(dome.host)
      : (dome.host ?? e);
  return R > 0 ? (e * e) / (2 * R) : 0;
}

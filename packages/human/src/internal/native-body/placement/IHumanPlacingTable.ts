import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import type { IAutoMovieHumanF1Placing } from "../f1-contracts/IAutoMovieHumanF1Placing";

/**
 * Injectable skeletal placement table expressing a human figure's relative
 * segment hierarchy, segment-local anatomical points, segment-local
 * orientation directions, and family path centre sequences.
 *
 * Mathematical and anatomical basis:
 * - Each joint carries its local origin offset in its parent's anatomical
 *   frame (`offset`, mm) and its reference relative rotation `A_parent^T A_child`.
 * - Each point `q` in segment `S` maps to figure world coordinates via the
 *   rigid body transform `p = o_S + A_S q`; each direction maps via `A_S q`.
 * - Isolating specimen coordinates into an injected `IHumanPlacingTable` keeps
 *   all kinematic frame composition and family reposing completely independent
 *   of any single specimen.
 */
export interface IHumanPlacingTable {
  /** Parent-first relative segment chain defining the reference skeleton. */
  readonly chain: readonly IAutoMovieHumanSegmentJoint[];
  /** Segment-local coordinates of anatomical datums and path centres, mm. */
  readonly points: Readonly<Record<string, IAutoMovieHumanF1Placing.IPlaced>>;
  /** Segment-local orientation vectors (chart `up`, relief `axis`/`turn`, normals). */
  readonly directions: Readonly<Record<string, IAutoMovieHumanF1Placing.IPlaced>>;
  /** Ordered centre datum names defining each conic family's path. */
  readonly paths: Readonly<Record<string, readonly string[]>>;
}

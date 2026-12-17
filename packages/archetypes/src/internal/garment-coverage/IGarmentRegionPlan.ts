import type { IGarmentOpening } from "./IGarmentOpening";

/** Evidence of one requirement that holds in every pose. */
export interface IGarmentRegionPlan {
  /** Shells whose names the requirement lists, in input order. */
  panels: number[];

  /** No listed shell is present. */
  missing: boolean;

  /** Required skin points that no held listed triangle reaches, as lowest render vertices, ascending. */
  uncovered: number[];

  /** Listed boundary edges inside the region. */
  openings: IGarmentOpening[];

  /** Distinct skin triangles whose centroid lies inside, ascending. */
  witnesses: number[];

  /** Flat pairs of distinct skin triangle and the fraction of its area inside. */
  required: number[];

  /** Flat pairs of holder triangle and the fraction of its area a listed triangle covers inside. */
  covered: number[];
}

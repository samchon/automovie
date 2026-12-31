import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISeparationGap } from "../../shape-separation/ISeparationGap";

/** The part of a whole line that lies inside a convex solid. */
export interface IPhysicalShapeRaySpan {
  /** Entry parameter, in metres for a unit direction. Negative behind the start. */
  enter: number;

  /** Unrounded entry in the original line parameter, with scale zero. */
  entry?: ISeparationGap;

  /** Absolute uncertainty of an unrefined entry, in metres of ray travel. */
  error?: number;

  /** Exit in the same parameter as entry. */
  leave: number;

  /** The exact exit is negative even when it can round to zero. */
  behind?: boolean;

  /** The outward unit normal of the surface at the entry. An exact one is worked out on its first reading. */
  readonly normal: IAutoMovieVector3;
}

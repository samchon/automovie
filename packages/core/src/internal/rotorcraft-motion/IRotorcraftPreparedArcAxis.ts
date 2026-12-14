import type { IRotorcraftArcAxis } from "./IRotorcraftArcAxis";
import type { IRotorcraftArcBounds } from "./IRotorcraftArcBounds";

/** Prepared normalization of an affine vector. */
export interface IRotorcraftPreparedArcAxis {
  at: (t: number) => IRotorcraftArcAxis;
  bounds: (from: number, to: number) => IRotorcraftArcBounds;
}

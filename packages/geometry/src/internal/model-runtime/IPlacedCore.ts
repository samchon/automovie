import type { ISeparationCore } from "../shape-separation/ISeparationCore";

/** A convex solid and where it stands. */
export interface IPlacedCore {
  readonly core: ISeparationCore;

  /** Place and turn of the core's own frame as `x, y, z, qx, qy, qz, qw`. */
  readonly place: Float64Array;
}

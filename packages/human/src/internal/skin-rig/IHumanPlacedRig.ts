import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

/** The rig of a skin in one pose. */
export interface IHumanPlacedRig {
  /** The values of its coordinates, which its shapes read. */
  readonly posed: AutoMovieGeometryRigPoseOperations.IPosedRig;

  /** The places of its links, which its skin reads. */
  readonly bones: readonly IAutoMovieResolvedBone[];
}

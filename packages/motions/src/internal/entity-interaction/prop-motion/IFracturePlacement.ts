import type { AutoMovieCoreConvexFracture } from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Rigid shard meshes under one frozen world placement.
 */
export interface IFracturePlacement {
  /** The world placement captured from the source at the fracture cue. */
  readonly frame: IAutoMovieRigidTransform;

  /** The closed piece meshes in the shared model frame, in site order. */
  readonly shards: readonly AutoMovieCoreConvexFracture.IShard[];
}

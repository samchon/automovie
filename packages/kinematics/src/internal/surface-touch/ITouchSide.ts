import type { AutoMovieGeometrySurfaceGapOperations } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** One surface in the form in which its distance from another one is read. */
export interface ITouchSide {
  /** The surface in its own axes. */
  readonly body: AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody;

  /** Those axes seen from the frame that names the surface, or `null` where they are those of the world. */
  readonly at: IAutoMovieRigidTransform | null;
}

import type { IAutoMoviePhysicalShapeCapsule } from "./IAutoMoviePhysicalShapeCapsule";

/** A capsule along local Y with dimensions in metres. */
export interface IAutoMoviePhysicsGeometryCapsule
  extends Readonly<Pick<IAutoMoviePhysicalShapeCapsule, "kind" | "radius" | "halfLength">> {}

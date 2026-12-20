import type { IAutoMoviePhysicalShapeSphere } from "./IAutoMoviePhysicalShapeSphere";

/** A sphere with a positive radius in metres. */
export interface IAutoMoviePhysicsGeometrySphere
  extends Readonly<Pick<IAutoMoviePhysicalShapeSphere, "kind" | "radius">> {}

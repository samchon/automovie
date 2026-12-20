import type { IAutoMoviePhysicsGeometryBox } from "./IAutoMoviePhysicsGeometryBox";
import type { IAutoMoviePhysicsGeometryCapsule } from "./IAutoMoviePhysicsGeometryCapsule";
import type { IAutoMoviePhysicsGeometryHull } from "./IAutoMoviePhysicsGeometryHull";
import type { IAutoMoviePhysicsGeometrySphere } from "./IAutoMoviePhysicsGeometrySphere";

/** Shape-local solid in metres. Its owner supplies placement and identity. */
export type IAutoMoviePhysicsGeometry =
  | IAutoMoviePhysicsGeometryBox
  | IAutoMoviePhysicsGeometryCapsule
  | IAutoMoviePhysicsGeometryHull
  | IAutoMoviePhysicsGeometrySphere;

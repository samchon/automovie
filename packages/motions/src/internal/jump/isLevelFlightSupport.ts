import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export function isLevelFlightSupport(frame: IAutoMovieRigidTransform): boolean {
  const up: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  return up.y >=
    Math.cos((AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180);
}

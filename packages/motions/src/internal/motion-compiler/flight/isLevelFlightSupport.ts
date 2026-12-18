import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Whether a support frame's upward axis lies within the film's angle
 * refinement tolerance of world +Y.
 *
 * The support rotation is applied through `AutoMovieCoreQuaternion.rotateVector`
 * and compared with the cosine of `AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE`.
 */
export function isLevelFlightSupport(frame: IAutoMovieRigidTransform): boolean {
  const up: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  return up.y >=
    Math.cos((AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180);
}

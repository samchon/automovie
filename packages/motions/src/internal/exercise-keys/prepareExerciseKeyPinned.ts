import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareExerciseKeyPinnedHeading } from "./prepareExerciseKeyPinnedHeading";

/**
 * Prepare a key placed by what bears it: the posture whose named bones' mean
 * is at a point, lifted by the key's lift.
 * Parameter body: The body.
 * Parameter yaw: The heading the exercise is entered on, degrees.
 * Parameter pin: The bones, or the grip sockets, that bear.
 * Parameter requested: Optional output demand containing every pin bone, or its
 * socket's bone; omitted, the full raw trunk read is retained.
 * Returns: The posture of a key, where their mean stays at a place in world
 * metres, with an optional genuine same-body ROM projector; every actual
 * direct joint still passes canonical admission.
 */
export function prepareExerciseKeyPinned(
  body: IAutoMovieMotionHumanBody,
  yaw: number,
  pin: readonly IAutoMovieMotionHumanExerciseKey.Pin[],
  requested?: readonly AutoMovieHumanoidBone[],
): (
  key: IAutoMovieMotionHumanExerciseKey.IKey,
  place: IAutoMovieVector3,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture {
  const posedAt: ReturnType<typeof prepareExerciseKeyPinnedHeading> =
    prepareExerciseKeyPinnedHeading(body, pin, requested);
  return (key, place, projection) => posedAt(key, yaw, place, projection);
}

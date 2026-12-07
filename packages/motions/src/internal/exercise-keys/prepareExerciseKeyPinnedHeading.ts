import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStrikingTrunkBones } from "../striking-body/prepareStrikingTrunkBones";
import { exerciseKeyPosed } from "./exerciseKeyPosed";
import { prepareExerciseKeyMean } from "./prepareExerciseKeyMean";

/**
 * Bind the same body and pin geometry when the heading follows the path.
 */
export function prepareExerciseKeyPinnedHeading(
  body: IAutoMovieMotionHumanBody,
  pin: readonly IAutoMovieMotionHumanExerciseKey.Pin[],
  requested?: readonly AutoMovieHumanoidBone[],
): (
  key: IAutoMovieMotionHumanExerciseKey.IKey,
  yaw: number,
  place: IAutoMovieVector3,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture {
  const mean: ReturnType<typeof prepareExerciseKeyMean> = prepareExerciseKeyMean(
    body,
    pin,
  );
  const trunk: ReturnType<typeof prepareStrikingTrunkBones> =
    prepareStrikingTrunkBones(body, requested);
  return (
    key: IAutoMovieMotionHumanExerciseKey.IKey,
    yaw: number,
    place: IAutoMovieVector3,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture => {
    const free: IAutoMovieMotionHumanPosture = exerciseKeyPosed(key, yaw);
    const offset: IAutoMovieVector3 = mean(
      free,
      requested === undefined && projection === undefined
        ? undefined
        : trunk(free),
    );
    return {
      ...free,
      root: {
        x: place.x - offset.x,
        y: place.y - offset.y + key.lift * body.measure.stature,
        z: place.z - offset.z,
      },
    };
  };
}

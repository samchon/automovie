import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanFloorRestHeight } from "../../../posture/internal/prepareHumanFloorRestHeight";
import { exerciseKeyPosed } from "../../../internal/exercise-keys/exerciseKeyPosed";
import { prepareExerciseKeyFrom } from "../../../internal/exercise-keys/prepareExerciseKeyFrom";
import { prepareExerciseKeyMean } from "../../../internal/exercise-keys/prepareExerciseKeyMean";

export namespace WorkoutEquipmentData {
  /*
   * The joint a hip thrust's back turns about.
   */
  export const BACK: readonly AutoMovieHumanoidBone[] = ["chest"];

  /*
   * The body lying flat on its back, its root at the origin, heading along
   * `+Z`.
   */
  export function flat(
    body: IAutoMovieMotionHumanBody,
  ): IAutoMovieMotionHumanPosture {
    return exerciseKeyPosed(
      prepareExerciseKeyFrom(body)({ pitch: -90 }, {}),
      0,
    );
  }

  /*
   * Height of the keyed back above its floor support, used by raised equipment.
   */
  export function backed(body: IAutoMovieMotionHumanBody): number {
    const lying: IAutoMovieMotionHumanPosture = flat(body);
    return (
      prepareHumanFloorRestHeight(body)(lying) +
      prepareExerciseKeyMean(body, BACK)(lying).y
    );
  }
}

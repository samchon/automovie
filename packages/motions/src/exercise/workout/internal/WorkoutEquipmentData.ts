import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanFloorRest } from "../../../posture/internal/prepareHumanFloorRest";
import { ExerciseKey } from "../../internal/ExerciseKey";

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
    return ExerciseKey.posed(ExerciseKey.from(body, { pitch: -90 }, {}), 0);
  }

  /*
   * Height of the keyed back above its floor support, used by raised equipment.
   */
  export function backed(body: IAutoMovieMotionHumanBody): number {
    const lying: IAutoMovieMotionHumanPosture = flat(body);
    return (
      prepareHumanFloorRest.height(body)(lying) +
      ExerciseKey.mean(body, lying, BACK).y
    );
  }
}

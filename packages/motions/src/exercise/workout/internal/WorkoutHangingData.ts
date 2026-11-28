import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { ExerciseKey } from "../../internal/ExerciseKey";

export namespace WorkoutHangingData {
  /*
   * Hanging at the arms' length.
   */
  export function hang(
    body: IAutoMovieMotionHumanBody,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    return ExerciseKey.from(body, {}, { shoulder: 178, raise: 10, elbow: 3 });
  }

  /*
   * A hanging kind: both hands grip the bar.
   */
  export function kind(
    reps: number,
    route: IAutoMovieMotionHumanWorkoutKind["route"],
  ): IAutoMovieMotionHumanWorkoutKind {
    return {
      base: "hanging",
      anchor: "bar",
      pin: ["gripLeft", "gripRight"],
      supports: [
        { part: "leftHand", kind: "grip", prop: true },
        { part: "rightHand", kind: "grip", prop: true },
      ],
      enter: 1,
      count: reps,
      route,
    };
  }
}

import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { ExerciseKey } from "../internal/ExerciseKey";
import { WorkoutKind } from "./WorkoutKind";
import { WorkoutStance } from "./WorkoutStance";

/*
 * A full turn on the left foot's ball with the arms as given at its half: a
 * workout kind of three steps, stood, half turned and closed.
 * Parameter duration: Each half turn's duration, seconds.
 * Parameter arms: The arms at the half turn.
 * Returns: The turn's workout kind.
 */
export function workoutTurn(
  duration: number,
  arms: IAutoMovieMotionHumanExerciseKey.ILimb,
): IAutoMovieMotionHumanWorkoutKind {
  return WorkoutStance.kind(
    ["leftToes"],
    [{ part: "leftFoot", kind: "pivot" }],
    0,
    1,
    (
      body: IAutoMovieMotionHumanBody,
    ): IAutoMovieMotionHumanWorkoutKind.IStep[] => [
      WorkoutKind.step(ExerciseKey.standing(body), 0, "reset", "stood"),
      WorkoutKind.step(
        ExerciseKey.prepareFrom(body)(
          { yaw: 180 },
          arms,
          {},
          { hip: 25, knee: 50 },
        ),
        duration,
        "turn",
        "half",
      ),
      WorkoutKind.step(
        { ...ExerciseKey.standing(body), yaw: 360 },
        duration,
        "close",
        "full",
      ),
    ],
  );
}

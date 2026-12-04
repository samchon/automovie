import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanWorkoutKind,
} from "@automovie/interface";

import { exerciseKeyStanding } from "../../internal/exercise-keys/exerciseKeyStanding";
import { prepareExerciseKeyFrom } from "../../internal/exercise-keys/prepareExerciseKeyFrom";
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
      WorkoutKind.step(exerciseKeyStanding(body), 0, "reset", "stood"),
      WorkoutKind.step(
        prepareExerciseKeyFrom(body)(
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
        { ...exerciseKeyStanding(body), yaw: 360 },
        duration,
        "close",
        "full",
      ),
    ],
  );
}

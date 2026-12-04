import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFieldThrow,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";
import { exerciseKeyStanding } from "../exercise-keys/exerciseKeyStanding";
import type { IFieldThrowKeys } from "./IFieldThrowKeys";

/** Prepare the event's arm placements relative to the body. */
export function fieldThrowKeys(
  body: IAutoMovieMotionHumanBody,
  event: IAutoMovieMotionHumanFieldThrow.Event,
  side: AutoMovieHumanSide,
): IFieldThrowKeys {
  function arm(
    throwing: IAutoMovieMotionHumanExerciseKey.ILimb,
    free: IAutoMovieMotionHumanExerciseKey.ILimb,
  ): [
    IAutoMovieMotionHumanExerciseKey.ILimb,
    IAutoMovieMotionHumanExerciseKey.ILimb,
  ] {
    return side === "left" ? [throwing, free] : [free, throwing];
  }
  const from: ReturnType<typeof prepareExerciseKeyFrom> =
    prepareExerciseKeyFrom(body);
  const wind: IAutoMovieMotionHumanExerciseKey.IKey =
    event === "shot"
      ? from(
          { pitch: 20 },
          { knee: 35, hip: 40, ankle: 15 },
          ...arm(
            { shoulder: 40, raise: 70, elbow: 140 },
            { shoulder: 90, raise: 20, elbow: 20 },
          ),
        )
      : event === "javelin"
        ? from(
            { pitch: -5 },
            { knee: 15, hip: 15, ankle: 5 },
            ...arm(
              { shoulder: -30, raise: 60, elbow: 10 },
              { shoulder: 90, raise: 10, elbow: 20 },
            ),
          )
        : from(
            { pitch: 10 },
            { knee: 25, hip: 25, ankle: 10 },
            ...arm(
              event === "hammer"
                ? { shoulder: 60, raise: 20, elbow: 5 }
                : { shoulder: 0, raise: 90, elbow: 5 },
              event === "hammer"
                ? { shoulder: 60, raise: 20, elbow: 5 }
                : { shoulder: 0, raise: 90, elbow: 10 },
            ),
          );
  const release: IAutoMovieMotionHumanExerciseKey.IKey = from(
    { pitch: 10 },
    { knee: 10, hip: 10, ankle: 0 },
    ...arm(
      event === "hammer"
        ? { shoulder: 120, raise: 20, elbow: 5 }
        : { shoulder: 120, raise: 30, elbow: 5 },
      { shoulder: 20, raise: 30, elbow: 30 },
    ),
  );
  return { wind, release, stand: exerciseKeyStanding(body) };
}

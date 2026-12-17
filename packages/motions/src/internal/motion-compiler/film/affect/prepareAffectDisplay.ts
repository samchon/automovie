import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPulses,
  IAutoMovieRandom,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../../../prepared-tracks/prepareHumanJointTrack";
import type { IAffectKey } from "./IAffectKey";
import { admitAffectPulses } from "./admitAffectPulses";
import { repeatAffectBeat } from "./repeatAffectBeat";

/**
 * Prepare one display as joint tracks added over the body.
 *
 * Each pulse is keyed where it turns, at rest there, so every span is a
 * minimum-jerk quintic, and the pulses add.
 *
 * @param shown The display.
 * @param start The film second it starts at.
 * @returns The tracks, or the findings on what cannot be keyed.
 */
export function prepareAffectDisplay(
  shown: IAutoMovieMotionHumanPulses,
  start: number,
): IAutoMovieResult<
  readonly IAutoMovieMotionHumanPreparedJoint[],
  IAutoMovieMotionError,
  null
> {
  const errors: readonly IAutoMovieMotionError[] = admitAffectPulses(shown);
  if (errors.length !== 0)
    return {
      success: false,
      value: null,
      errors: errors.map(
        (error: IAutoMovieMotionError): IAutoMovieMotionError => ({
          ...error,
          location: { ...error.location, filmTime: start },
        }),
      ),
    };
  const { duration, amplitude }: IAutoMovieMotionHumanPulses = shown;
  const random: IAutoMovieRandom = AutoMovieCoreRandom.createRandom(
    AutoMovieCoreRandom.deriveSeed(
      "affect",
      shown.seed ?? `${shown.name}@${start}`,
    ),
  );
  return {
    success: true,
    value: shown.pulses.flatMap(
      ({
        angles,
        pattern,
      }: IAutoMovieMotionHumanPulses.IPulse): IAutoMovieMotionHumanPreparedJoint[] => {
        const keys: readonly IAffectKey[] =
          pattern.type === "keys"
            ? pattern.keys.map(
                ({
                  share = 0,
                  seconds = 0,
                  value,
                }: IAutoMovieMotionHumanPulses.IKey): IAffectKey => [
                  share * duration + seconds,
                  value,
                ],
              )
            : repeatAffectBeat(pattern, duration, amplitude, random);
        // A display too short for one beat shows none.
        if (keys.length === 0) return [];
        return angles.map(
          ({
            bone,
            x = 0,
            y = 0,
            z = 0,
          }: IAutoMovieMotionHumanPulses.IBone): IAutoMovieMotionHumanPreparedJoint =>
            prepareHumanJointTrack({
              start,
              end: start + duration,
              bone,
              blend: "add",
              angles: keys.map(([time, value]: IAffectKey) => ({
                type: "stop" as const,
                time: start + time,
                value: {
                  x: amplitude * value * x,
                  y: amplitude * value * y,
                  z: amplitude * value * z,
                },
              })),
            }),
        );
      },
    ),
  };
}

import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../../../human-refusal-diagnostics/admitHumanNumericRange";
import { prepareHumanJointTrack } from "../../../prepared-tracks/prepareHumanJointTrack";
import { AFFECT_FORMS } from "./AFFECT_FORMS";
import type { IAffectBone } from "./IAffectBone";
import type { IAffectForm } from "./IAffectForm";
import type { IAffectKey } from "./IAffectKey";
import type { IAffectPulse } from "./IAffectPulse";

/**
 * Prepare one shown affect as joint tracks added over the body.
 *
 * Each pulse is keyed where it turns, at rest there, so every span is a
 * minimum-jerk quintic, and the pulses add. Amplitudes and timings are
 * provisional except where a display cites a measurement.
 *
 * @param shown The display.
 * @param start The film second it starts at.
 * @returns The tracks, or the finding on a length that cannot hold it.
 */
export function prepareAffectDisplay(
  shown: IAutoMovieMotionHumanAffect.IDisplay,
  start: number,
): IAutoMovieResult<
  readonly IAutoMovieMotionHumanPreparedJoint[],
  IAutoMovieMotionError,
  null
> {
  const form: IAffectForm = AFFECT_FORMS[shown.kind];
  const length: number = shown.duration ?? form.length;
  const amplitude: number = shown.amplitude ?? 1;
  for (const admitted of [
    admitHumanNumericRange("duration", length, {
      kind: "range",
      minimum: form.least,
      maximum: null,
      unit: "s",
      open: "minimum",
    }),
    admitHumanNumericRange("amplitude", amplitude, {
      kind: "range",
      minimum: null,
      maximum: null,
      unit: "",
    }),
  ])
    if (!admitted.success)
      return {
        ...admitted,
        errors: admitted.errors.map(
          (error: IAutoMovieMotionError): IAutoMovieMotionError => ({
            ...error,
            location: { ...error.location, filmTime: start },
          }),
        ),
      };
  const pulses: readonly IAffectPulse[] = form.pulses({
    length,
    amplitude,
    random: AutoMovieCoreRandom.createRandom(
      AutoMovieCoreRandom.deriveSeed(
        "affect",
        shown.seed ?? `${shown.kind}@${start}`,
      ),
    ),
  });
  return {
    success: true,
    value: pulses.flatMap(
      ({ angles, keys }: IAffectPulse): IAutoMovieMotionHumanPreparedJoint[] =>
        angles.map(
          ([bone, [x, y, z]]: IAffectBone): IAutoMovieMotionHumanPreparedJoint =>
            prepareHumanJointTrack({
              start,
              end: start + length,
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
        ),
    ),
  };
}

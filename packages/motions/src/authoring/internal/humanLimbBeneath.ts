import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanLimbBeneath } from "./IHumanLimbBeneath";

/*
 * What a part beneath holds a limb by at a second: the last of the context's
 * `beneath` parts' limb tracks on it, or posture tracks with a goal for it,
 * whose window holds the second, as the evaluator lays later tracks over
 * earlier ones; none when no part beneath holds the limb then.
 */
export function humanLimbBeneath(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  seconds: number,
): IHumanLimbBeneath | undefined {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const track:
    | IAutoMovieMotionHumanPreparedLimb
    | IAutoMovieMotionHumanPreparedPosture
    | undefined = parts
    .flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanPreparedTrack[] => part.tracks,
    )
    .filter(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): track is
        | IAutoMovieMotionHumanPreparedLimb
        | IAutoMovieMotionHumanPreparedPosture =>
        track.from <= seconds &&
        seconds <= track.to &&
        (track.type === "limb"
          ? track.limb === limb
          : track.type === "posture" &&
            track.channels.includes(limb) &&
            track.read(seconds).limbs[limb] !== undefined),
    )
    .at(-1);
  if (track === undefined) return undefined;
  if (track.type === "posture") return { limb };
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    track.input === undefined
      ? undefined
      : parts
          .flatMap(
            (
              part: IAutoMovieMotionHumanPreparedPart,
            ): readonly IAutoMovieMotionHumanPreparedInput[] => part.inputs,
          )
          .find(
            (input: IAutoMovieMotionHumanPreparedInput): boolean =>
              input.name === track.input,
          );
  return { limb, track, ...(input === undefined ? {} : { input }) };
}

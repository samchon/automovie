import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanLimbBeneath } from "./IHumanLimbBeneath";

/*
 * The limb track a part beneath writes for a limb at a second: the last of
 * the context's `beneath` parts' tracks on that limb whose window holds the
 * second, as the evaluator lays later tracks over earlier ones, with the live
 * input its goal is held in; none when no part beneath writes the limb then.
 *
 * It reads prepared data only, so a command keys over what lies beneath it
 * without sampling a motion.
 */
export function humanLimbBeneath(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  seconds: number,
): IHumanLimbBeneath | undefined {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const track: IAutoMovieMotionHumanPreparedLimb | undefined = parts
    .flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanPreparedTrack[] => part.tracks,
    )
    .filter(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): track is IAutoMovieMotionHumanPreparedLimb =>
        track.type === "limb" &&
        track.limb === limb &&
        track.from <= seconds &&
        seconds <= track.to,
    )
    .at(-1);
  if (track === undefined) return undefined;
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
  return { track, ...(input === undefined ? {} : { input }) };
}

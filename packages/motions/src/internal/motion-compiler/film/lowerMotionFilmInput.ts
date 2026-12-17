import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import type { IMotionFilmInput } from "./IMotionFilmInput";
import { placeCueTrack } from "./cues/placeCueTrack";

/**
 * Turn the declared cue tracks of a film into film seconds, once, before
 * anything is planned. A refused track keeps the rows before the refused one,
 * and every other track stays whole.
 *
 * @param input The authored film.
 * @returns The lowered input, with the refused rows named by their track.
 */
export function lowerMotionFilmInput(
  input: IAutoMovieMotionHumanPerformance.IInput,
): IAutoMovieResult<IMotionFilmInput, IAutoMovieMotionError> {
  const { cues: declared, ...rest } = input;
  if (declared === undefined) return { success: true, value: rest };
  const cues: Record<string, readonly IAutoMovieScheduleCue[]> = {};
  const errors: IAutoMovieMotionError[] = [];
  for (const [name, track] of Object.entries(declared)) {
    const placed: ReturnType<typeof placeCueTrack> = placeCueTrack(track);
    cues[name] = placed.value ?? [];
    if (!placed.success)
      for (const finding of placed.errors)
        errors.push({ ...finding, axis: `cues.${name}.${finding.axis}` });
  }
  const value: IMotionFilmInput = { ...rest, cues };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

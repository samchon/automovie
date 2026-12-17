import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPlayback,
} from "@automovie/interface";

import { prepareHumanPlaybackState } from "../../performance-playback/prepareHumanPlaybackState";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { createMotionPlayback } from "./createMotionPlayback";
import { lowerMotionFilmInput } from "./lowerMotionFilmInput";

/**
 * Prepare a whole film once, its people, props and physics, and return a
 * playback that only reads.
 *
 * @param input The seed, the performers, the props and the composition.
 * @returns The playback, with what the film could not realize among its errors.
 * @throws {Error} For structural errors, such as an unknown subject, colliding
 *   entity ids or a declared read cycle.
 */
export function compileMotionFilm(
  input: IAutoMovieMotionHumanPerformance.IInput,
): IAutoMovieMotionHumanPlayback {
  const lowered: ReturnType<typeof lowerMotionFilmInput> =
    lowerMotionFilmInput(input);
  const state: IHumanPerformanceState = prepareHumanPlaybackState(
    lowered.value,
  );
  return createMotionPlayback({
    input,
    state,
    windows: [],
    diagnostics: [
      ...(lowered.success ? [] : lowered.errors),
      ...(lowered.warnings ?? []),
      ...(state.diagnostics ?? []),
    ],
  });
}

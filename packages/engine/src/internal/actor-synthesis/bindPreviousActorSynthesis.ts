import type {
  IAutoMovieActionSynthesizer,
  IAutoMovieBeatEndState,
} from "@automovie/interface";

/**
 * Bind verified prior rows once when the synthesizer supplies an optional
 * `bindPrevious` member, as the reference actor synthesizer does; any other
 * synthesizer is returned unchanged and receives the rows per call.
 *
 * @param synthesize The shot's synthesizer.
 * @param previous The verified prior beat state, if any.
 * @returns A synthesizer bound to `previous`, or `synthesize` itself.
 */
export function bindPreviousActorSynthesis(
  synthesize: IAutoMovieActionSynthesizer & {
    bindPrevious?: (
      previous: IAutoMovieBeatEndState | null | undefined,
    ) => IAutoMovieActionSynthesizer;
  },
  previous: IAutoMovieBeatEndState | null | undefined,
): IAutoMovieActionSynthesizer {
  return synthesize.bindPrevious?.(previous) ?? synthesize;
}

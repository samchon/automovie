import type {
  IAutoMovieActionSynthesizer,
  IAutoMovieBeatEndState,
} from "@automovie/interface";
import { PREPARE_PREVIOUS_ACTOR_SYNTHESIS } from "./PREPARE_PREVIOUS_ACTOR_SYNTHESIS";

/** Bind verified prior rows when the synthesizer supplies the hook. */
export function bindPreviousActorSynthesis(
  synthesize: IReferenceActorSynthesizer,
  previous: IAutoMovieBeatEndState | null | undefined,
): IAutoMovieActionSynthesizer {
  return synthesize[PREPARE_PREVIOUS_ACTOR_SYNTHESIS]?.(previous) ?? synthesize;
}

/** A synthesizer that may supply a shot-scoped binding. */
type IReferenceActorSynthesizer = IAutoMovieActionSynthesizer & {
  [PREPARE_PREVIOUS_ACTOR_SYNTHESIS]?: (
    previous: IAutoMovieBeatEndState | null | undefined,
  ) => IAutoMovieActionSynthesizer;
};

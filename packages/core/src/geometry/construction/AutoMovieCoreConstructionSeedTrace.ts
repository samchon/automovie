import type { IAutoMovieConstructionSeedTrace } from "@automovie/interface";

import { emitConstructionSeedTrace } from "../../internal/solid-construction/emitConstructionSeedTrace";

/**
 * Detached evidence from the existing bounded seed search, in chart mm/radians.
 * Null gap/chart means the actual branch had no finite reading, never zero. A
 * null candidate-completion iteration means not applicable; meet-end owns the
 * actual accepted Newton update count for that local solve.
 */
export namespace AutoMovieCoreConstructionSeedTrace {
  /** Publish a copied finite state without retaining a callback or chart. */
  export function emit(
    sink: IAutoMovieConstructionSeedTrace.Sink | undefined,
    event: IAutoMovieConstructionSeedTrace.IEvent,
  ): void {
    return emitConstructionSeedTrace(sink, event);
  }
}

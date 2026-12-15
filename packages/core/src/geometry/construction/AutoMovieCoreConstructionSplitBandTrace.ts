import type { IAutoMovieConstructionSplitBandTrace } from "@automovie/interface";

import { emitConstructionSplitBandTrace } from "../../internal/construction-split/emitConstructionSplitBandTrace";
import { targetsConstructionSplitBandTrace } from "../../internal/construction-split/targetsConstructionSplitBandTrace";

/**
 * Detached observations of the strip's existing column and local-scale work.
 * Ribbon first/second vectors differentiate the dimensionless cross parameter,
 * not physical station mm. A backward column has no forward log target.
 */
export namespace AutoMovieCoreConstructionSplitBandTrace {
  /** Copy an event before calling its observer; absent observers retain nothing. */
  export function emit(
    sink: IAutoMovieConstructionSplitBandTrace.Sink | undefined,
    event: IAutoMovieConstructionSplitBandTrace.IEvent,
  ): void {
    return emitConstructionSplitBandTrace(sink, event);
  }

  /** Give infinite backward targets an explicit JSON-safe state. */
  export function targets(
    values: readonly number[],
    backward: readonly number[],
  ): IAutoMovieConstructionSplitBandTrace.ITarget[] {
    return targetsConstructionSplitBandTrace(values, backward);
  }
}

import type {
  IAutoMovieConstructionSplitBandTraceEventLocalPass,
} from "./IAutoMovieConstructionSplitBandTraceEventLocalPass";
import type {
  IAutoMovieConstructionSplitBandTraceEventMinorant,
} from "./IAutoMovieConstructionSplitBandTraceEventMinorant";
import type {
  IAutoMovieConstructionSplitBandTraceEventPrepared,
} from "./IAutoMovieConstructionSplitBandTraceEventPrepared";
import type {
  IAutoMovieConstructionSplitBandTraceEventRefusal,
} from "./IAutoMovieConstructionSplitBandTraceEventRefusal";
import type {
  IAutoMovieConstructionSplitBandTraceTargetBackward,
} from "./IAutoMovieConstructionSplitBandTraceTargetBackward";
import type {
  IAutoMovieConstructionSplitBandTraceTargetFinite,
} from "./IAutoMovieConstructionSplitBandTraceTargetFinite";

/**
 * Detached observations of the strip's existing column and local-scale work.
 * Ribbon first/second vectors differentiate the dimensionless cross parameter,
 * not physical station mm. A backward column has no forward log target.
 */
export namespace IAutoMovieConstructionSplitBandTrace {
  /** A synchronous nonthrowing observer; it receives no producer-owned vectors. */
  export type Sink = (event: IEvent) => void;

  /** A finite log target, or its explicit absence on a backward column. */
  export type ITarget =
    | IAutoMovieConstructionSplitBandTraceTargetFinite
    | IAutoMovieConstructionSplitBandTraceTargetBackward;

  /** One target change made by the existing local iteration. */
  export interface IAdjustment {
    /** Column in clock order. */
    column: number;
    /** The existing branch that changed the target. */
    reason: "above-own" | "predicate";
    /** New finite logarithmic target. */
    goal: number;
    /** The new monotone factor, only for a predicate adjustment. */
    lower: number | null;
  }

  /**
   * Actual prepared columns, local passes, one certified attenuation or
   * refusal.
   */
  export type IEvent =
    | IAutoMovieConstructionSplitBandTraceEventPrepared
    | IAutoMovieConstructionSplitBandTraceEventLocalPass
    | IAutoMovieConstructionSplitBandTraceEventMinorant
    | IAutoMovieConstructionSplitBandTraceEventRefusal;
}

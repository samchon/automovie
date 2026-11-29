import type { IAutoMovieBlendColumn } from "./IAutoMovieBlendColumn";
import type { IAutoMovieConstructionLocalScaleMinorant } from "./IAutoMovieConstructionLocalScaleMinorant";

/**
 * Detached observations of the strip's existing column and local-scale work.
 * Ribbon first/second vectors differentiate the dimensionless cross parameter,
 * not physical station mm. A backward column has no forward log target.
 */
export namespace IAutoMovieConstructionSplitBandTrace {
  /** A synchronous nonthrowing observer; it receives no producer-owned vectors. */
  export type Sink = (event: Event) => void;

  /** A finite log target, or its explicit absence on a backward column. */
  export type Target = ITargetFinite | ITargetBackward;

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
  export type Event =
    | IEventPrepared
    | IEventLocalPass
    | IEventMinorant
    | IEventRefusal;

  /** The `kind: "finite"` variant of `Target`. */
  export interface ITargetFinite {
    /** Discriminator: a forward column's finite target. */
    kind: "finite";

    /** The target, the natural logarithm of a ribbon scale. */
    value: number;
  }

  /** The `kind: "backward"` variant of `Target`. */
  export interface ITargetBackward {
    /** Discriminator: a backward column, which has no forward target. */
    kind: "backward";
  }

  /** The `kind: "prepared"` variant of `Event`. */
  export interface IEventPrepared {
    /** Discriminator: the columns are prepared. */
    kind: "prepared";

    /** The band's name. */
    name: string;

    /** Each column's matched phase along the child rail, in clock order. */
    childPhases: number[];

    /** The prepared blend columns, in clock order. */
    columns: IAutoMovieBlendColumn[];

    /** The indices of the backward columns. */
    backward: number[];

    /** The indices of the forward columns, in clock order. */
    forwardIndices: number[];

    /**
     * Each forward column's largest ribbon scale that keeps it monotone along
     * its chord, in `forwardIndices` order.
     */
    factors: number[];

    /** The one ribbon scale under which every forward column stays monotone. */
    commonFactor: number;
  }

  /** The `kind: "local-pass"` variant of `Event`. */
  export interface IEventLocalPass {
    /** Discriminator: one pass of the local scale field. */
    kind: "local-pass";

    /** The pass's index, from 0. */
    pass: number;

    /** The indices of the backward columns. */
    backward: number[];

    /** Each column's own log target at the pass's start. */
    own: Target[];

    /**
     * Each column's log target at the pass's start, lowered wherever the
     * smoothing carried the field above the column's own.
     */
    goal: Target[];

    /**
     * Each column's log envelope: the least of every goal raised by the slope
     * over its distance around the band, at most zero.
     */
    envelope: number[];

    /** Each column's envelope after Gaussian smoothing, log scale. */
    smooth: number[];

    /** Each column's ribbon scale, the exponential of `smooth`. */
    field: number[];

    /** The target changes the pass made. */
    adjustments: IAdjustment[];

    /** Whether the pass changed no target, so its field is the result. */
    settled: boolean;
  }

  /** The `kind: "minorant"` variant of `Event`. */
  export interface IEventMinorant {
    /** Discriminator: the certified uniform attenuation. */
    kind: "minorant";

    /** The attenuation of the last field and its certification. */
    result: IAutoMovieConstructionLocalScaleMinorant.Result;
  }

  /** The `kind: "refusal"` variant of `Event`. */
  export interface IEventRefusal {
    /** Discriminator: the band was refused. */
    kind: "refusal";

    /**
     * The stage that refused: the rails' correspondence, the column build, the
     * common factor, the local field, or publication.
     */
    stage: "correspondence" | "columns" | "common" | "local" | "publication";

    /** Why the band was refused. */
    reason: string;

    /** The local pass that refused, or null outside the local stage. */
    pass: number | null;
  }
}

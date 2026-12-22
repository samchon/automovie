import type { BodyChoices } from "./BodyChoices";
import type { IBodyPiece } from "./IBodyPiece";
import type { IBodyRefusal } from "./IBodyRefusal";

/**
 * What a solve found for the bodies that change together.
 *
 * It is plain data. Nothing of the search is in it, so it weighs what its arrays
 * weigh, and two solutions can be compared.
 */
export interface IBodySolution {
  /** The spans in which the bodies change, increasing in time. Elsewhere the reference is shown. */
  readonly pieces: readonly IBodyPiece[];
  /** The controls of all pieces in order, each with the variables of every body in order. */
  readonly controls: Float64Array;
  readonly choices: BodyChoices;
  /** Why limits stay missed, one for each span that no change keeps. */
  readonly refusals: readonly IBodyRefusal[];
  readonly effort: IBodySolution.IEffort;
}

/** Companion types of {@link IBodySolution}. */
export namespace IBodySolution {
  /** What the search took. The counts are the same for the same input on every machine. */
  export interface IEffort {
    /** Descents, over all windows and passes. */
    readonly solves: number;
    /** Newton steps of all descents. Each solves the joined system and factors it at most once. */
    readonly steps: number;
    /** The points at which the limits were read to judge a step. */
    readonly trials: number;
    /** The instants whose limits were kept or looked at. */
    readonly instants: number;
    /** The bytes of rows, curvature and system in the largest descent. */
    readonly bytes: number;
  }
}

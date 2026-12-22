import type { BodyChoices } from "./BodyChoices";
import type { IBodyRefusal } from "./IBodyRefusal";

/**
 * What a solve found for the bodies that change together.
 *
 * It is plain data. Nothing of the search is in it, so it weighs what its arrays
 * weigh, and two solutions can be compared.
 */
export interface IBodySolution {
  /**
   * The film seconds of the nodes of the change, increasing. A cubic runs from
   * one to the next. Where the reference jumps, one second has two nodes.
   */
  readonly times: Float64Array;
  /** The change at each node, node after node, each with the variables of every body in order. */
  readonly changes: Float64Array;
  /** The rate of the change at each node, laid out as the changes. */
  readonly rates: Float64Array;
  readonly choices: BodyChoices;
  /** Why limits stay missed, one for each span that no change keeps. */
  readonly refusals: readonly IBodyRefusal[];
  readonly effort: IBodySolution.IEffort;
}

/** Companion types of {@link IBodySolution}. */
export namespace IBodySolution {
  /** What the search took. The counts are the same for the same input on every machine. */
  export interface IEffort {
    /** Descents, over all keys and windows. */
    readonly solves: number;
    /** Newton steps of all descents. Each solves its system and factors it at most once. */
    readonly steps: number;
    /** The controls that all those steps eliminated. */
    readonly eliminated: number;
    /** The points at which the limits were read to judge a step. */
    readonly trials: number;
    /** The instants whose limits were kept or looked at. */
    readonly instants: number;
    /** The bytes of rows, curvature and system in the largest descent. */
    readonly bytes: number;
  }
}

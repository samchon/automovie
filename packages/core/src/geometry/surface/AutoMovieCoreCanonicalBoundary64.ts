import type {
  IAutoMovieCanonicalBoundary64,
  IAutoMovieCanonicalBoundaryPhase64,
} from "@automovie/interface";

import * as implementation from "../../internal/curve/engineCanonicalBoundary64";

/**
 * Address exact normalized boundary phases and partition declared interval
 * uses.
 *
 * Phase keys preserve the dyadic affine combination before binary64 rounding.
 * The caller supplies exact authority IDs when partitioning uses.
 */
export namespace AutoMovieCoreCanonicalBoundary64 {
  /**
   * Evaluate (1-t)start+t end exactly for finite normalized binary64 inputs.
   * The key is `d:<odd hexadecimal numerator>p<binary exponent>`; zero is
   * d:0p0. The numeric view is rounded once to nearest, ties to even. Endpoints
   * retain their input value, including signed zero; interior numeric views may
   * round onto an endpoint while their exact key remains distinct. Inputs are
   * immutable.
   */
  export function phase(
    start: number,
    end: number,
    t: number,
  ): IAutoMovieCanonicalBoundaryPhase64 {
    return implementation.phase(start, end, t);
  }

  /**
   * Invert an exact phase key within a directed normalized interval. Key/value
   * disagreement, noncanonical keys, phases outside the exact interval and an
   * interior inverse rounded to 0 or 1 throw. Exact endpoints return 0/1.
   * Authority IDs are absent from this ABI and must be checked by the caller.
   * An interior numeric phase coinciding with an endpoint remains valid when
   * its key distinguishes it and the inverse coordinate is representably
   * interior. A rounded inverse need not reproduce that key through phase;
   * retain the canonical input key across restrictions rather than
   * reconstructing identity.
   */
  export function local(
    start: number,
    end: number,
    q: IAutoMovieCanonicalBoundaryPhase64,
  ): number {
    return implementation.local(start, end, q);
  }

  /**
   * Order admitted exact phase keys without using their rounded numeric views.
   * Distinct dyadics can have the same view; their identity and order remain
   * distinct.
   */
  export function compare(
    a: IAutoMovieCanonicalBoundaryPhase64,
    b: IAutoMovieCanonicalBoundaryPhase64,
  ): -1 | 0 | 1 {
    return implementation.compare(a, b);
  }

  /**
   * Invert the supplied finite monotone map between its authored local anchors.
   * Anchors include local 0 and 1 in increasing local order; their exact phases
   * are strictly directed. Exact authored addresses retain their original
   * local. Foreign phases are bracketed by those anchors and bisected in
   * ordered positive binary64 bits until an exact hit or adjacent representable
   * locals remain. An unattainable phase returns an interior bracketing local,
   * with its original canonical identity retained by the caller. No continuous
   * inverse is certified. A reversal within the map, inconsistent anchor,
   * out-of-range target or unrepresentable interior inverse throws.
   */
  export function inverse(
    forward: (local: number) => IAutoMovieCanonicalBoundaryPhase64,
    target: IAutoMovieCanonicalBoundaryPhase64,
    anchors: IAutoMovieCanonicalBoundary64.IInverseAnchors,
  ): number {
    return implementation.inverse(forward, target, anchors);
  }

  /**
   * Partition each named authority at all declared binary64 endpoints. Returned
   * atoms are increasing open intervals, sorted by authority and start; IDs
   * within an atom are sorted. Input walk is the patch's coherent boundary walk
   * relative to increasing local side parameter (+1 bottom/right, -1 top/left).
   * Output walks multiply that sign by sign(end-start), so all use the
   * increasing canonical atom direction. Empty coverage and
   * conflicting/overfull incidence remain explicit diagnostics; they neither
   * throw nor certify source topology. Three global uses can describe a coarse
   * interval and two finer intervals with two uses per atom. Authority and use
   * IDs must be nonempty strings, and use IDs must be unique across all
   * authorities. Invalid intervals or walks other than -1 and 1 throw.
   */
  export function partition(
    uses: IAutoMovieCanonicalBoundary64.IPartitionUses,
  ): IAutoMovieCanonicalBoundary64.IPartitionResult {
    return implementation.partition(uses);
  }
}

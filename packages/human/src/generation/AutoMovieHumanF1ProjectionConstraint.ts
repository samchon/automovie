import { humanF1ProjectionConstraintSolve } from "../internal/native-body/f1-projection-constraint/humanF1ProjectionConstraintSolve";

/** Solve a bounded F1 projection constraint. */
export namespace AutoMovieHumanF1ProjectionConstraint {
  /**
   * Resolve one locked-field projection request on a declared finite candidate
   * domain.
   *
   * The projection is the breast cap's rail-to-pole chord. The engineering
   * converter does not call this solve while the breast mound has no single
   * representation; the bracket [base/4, 4 base] is the declared candidate
   * domain.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Nine actual candidate tapes bracket the requested bust before the existing scalar root solve. A candidate-local bare tape is checked only against that candidate, never used as a global moving-plane lower bound; multiple target probes leave projection unidentified.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One evaluator supplies bust and its candidate-local bare tape; one finite bracket policy owns inversion.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An unavailable or nonmonotone reading throws; no evaluator value is fabricated and no tissue field is relaxed.
   * @evidence contracts/development/common.md#meaningful-documentation Projection and tapes use physical mm; returned resolution is an input constraint result rather than shape acceptance.
   * @evidence contracts/development/implementation.md#efficient-algorithms Nine probes and at most64 existing bracketed-root iterations, followed by an actual residual reading.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure bounded scalar solve has no work across calls to coordinate.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Only bounded probes and a scalar result survive the synchronous evaluator calls.
   */
  export function solve(
    base: number,
    target: number,
    tolerance: number,
    read: (projection: number) => ISolveReadResult,
  ): ISolveResult {
    return humanF1ProjectionConstraintSolve(base, target, tolerance, read);
  }

  /** The result of the `read` argument of `solve`. */
  export interface ISolveReadResult {
    /** The bust tape at the candidate projection, mm. */
    bust: number;

    /** The candidate's bare tape, mm; `bust` below it is refused. */
    bareBust: number;
  }

  /** The result of `solve`. */
  export interface ISolveResult {
    /**
     * `resolved` when `actual` meets the target within the tolerance;
     * otherwise `unavailable` with `reason`. `infeasible` is never produced:
     * nine finite probes cannot prove that no projection in the declared
     * domain meets the target.
     */
    status: "resolved" | "infeasible" | "unavailable";

    /** The solved projection, mm, or null when no single bracket holds one. */
    projection: number | null;

    /** The bust tape read at `projection`, mm, or null with it. */
    actual: number | null;

    /** Why the projection is not resolved, or null when it is. */
    reason: string | null;
  }
}

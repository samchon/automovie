import type { AutoMovieBernsteinPolynomial64 } from "../curve/AutoMovieBernsteinPolynomial64";
import type { IAutoMovieBicubicAtlasTessellation64 } from "../mesh/IAutoMovieBicubicAtlasTessellation64";
import type { AutoMovieVector3Tuple } from "../primitive/AutoMovieVector3Tuple";
import type { IAutoMovieCanonicalBoundaryPhase64 } from "../primitive/IAutoMovieCanonicalBoundaryPhase64";

/**
 * Canonical boundary coefficient identities and shared position evaluation
 * state.
 */
export namespace IAutoMoviePrepareBicubicAtlasBoundary64 {
  /**
   * Canonical curves, coefficient equivalences and complete edge uses. Every
   * side of every patch has one binding: the stated one, the interval that a
   * side with the same four control IDs states, or the whole of the cubic of
   * its own four control IDs.
   *
   * Identity comes from declared IDs and phase keys. Position comparisons
   * qualify those relations. Consistent restricted nets on different named
   * intervals retain their own fields with a conformity diagnostic. Planning
   * omits patches incident on reported coefficient conflicts.
   *
   * Supply finite coefficient tuples. Authority control indices must be safe
   * original ordinals. Keep borrowed controls, bindings and all returned caches
   * stable while the atlas runs.
   */
  export interface IResult {
    /**
     * Authority ID to its four cubic controls in millimetres. A curve that no
     * input states is the cubic of a side's own four control IDs, after the
     * stated curves have placed the controls it shares with them.
     */
    curves: Map<string, AutoMovieBernsteinPolynomial64>;

    /**
     * PatchID:side key to the binding of that side, for every side of every
     * patch. Stated bindings are borrowed. The others are new and have an empty
     * normalFan, so at one boundary point they share one normal among
     * themselves and none with a stated fan.
     */
    bindings: Map<
      string,
      IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding
    >;

    /**
     * Resolve a control:id or authority:name:phaseKey identity to its
     * equivalence representative, path-compressing the private alias map. An
     * unrelated key returns unchanged; this callback performs no admission.
     */
    root: (key: string) => string;

    /**
     * Return the shared cached millimetre point for an admitted authority and
     * exact canonical phase. Missing authority/key admission is a caller error;
     * evaluation exceptions propagate. The returned tuple aliases positions and
     * must not be mutated.
     */
    canonicalPoint: (
      authority: string,
      phase: IAutoMovieCanonicalBoundaryPhase64,
    ) => AutoMovieVector3Tuple;
    /**
     * Mutable equivalence-root to constructed millimetre point cache, initially
     * populated by coefficient constraints and extended lazily by
     * canonicalPoint.
     */
    positions: Map<string, AutoMovieVector3Tuple>;

    /**
     * Equivalence-root keys whose constructed coefficient assignments disagree.
     * A cached representative remains available, but its conflict persists.
     */
    conflicts: Set<string>;

    /**
     * Patch ID to canonical-relation qualification messages when complete-edge
     * ID peers declare different authoritative intervals. Finite consistent
     * fields remain available, without inter-authority conformity assurance.
     */
    diagnostics: Map<string, string[]>;
  }
}

import type { IHumanTongueHullGuardResult } from "./IHumanTongueHullGuardResult";
import type { IHumanTongueHullPiece } from "./IHumanTongueHullPiece";

/**
 * Prepared 3-piece tongue deformed convex-hull broad-phase guard.
 *
 * Built once at rest from AutoMovie's procedural tongue parameterization
 * (`tongue_back`, `tongue_middle`, `tongue_tip`) and evaluated across posed
 * deformations without rerunning Quickhull. Complements, and never replaces,
 * `fitHumanTongueContact`'s exact concave oral-lining narrow-phase solver.
 */
export interface IHumanTongueHullGuard {
  /** The three rest anatomical tongue hull pieces in posterior-to-anterior order. */
  readonly pieces: readonly [
    IHumanTongueHullPiece,
    IHumanTongueHullPiece,
    IHumanTongueHullPiece,
  ];

  /** Evaluate broad-phase signed distances from `queryPoints` to the posed 3-piece tongue hulls. */
  evaluate(
    deformedTongueVertices: Float64Array | Float32Array,
    queryPoints: Float64Array | Float32Array,
    clearance?: number,
  ): IHumanTongueHullGuardResult;
}

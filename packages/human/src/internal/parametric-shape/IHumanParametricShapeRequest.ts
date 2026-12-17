import type {
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanModeAUpdate } from "./IHumanModeAUpdate";
import type { IHumanParametricShapeDiagnostics } from "./IHumanParametricShapeDiagnostics";

/**
 * One interactive slider-frame request for a prepared real-time parametric
 * human shape session (#5154).
 *
 * Omitting all fields evaluates the exact neutral identity fast path,
 * reproducing the master rest positions, normals and morph targets
 * bit-identically.
 */
export interface IHumanParametricShapeRequest {
  /** Optional Mode-A owner-keyed wall-scaling update. */
  readonly modeA?: IHumanModeAUpdate;

  /** Optional Mode-B shape basis weights by component name. */
  readonly modeB?: ReadonlyMap<string, number> | Readonly<Record<string, number>>;

  /**
   * Optional live anatomical segment frames in millimetres. When omitted and
   * `nativeFields` is provided, the session uses its native adapter or the
   * selected provider's skeleton extraction when no adapter was configured.
   */
  readonly skeletonFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;

  /**
   * Replace only the left eye, limb and digit frames in world millimetres.
   * Omit to reuse the neutral left measurements or, on a symmetric master,
   * to reflect the updated right frames.
   */
  readonly leftFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;

  /**
   * Complete native inputs for configured wall and skeleton consumers.
   * Explicit updates take precedence for each consumer. Nose and breast
   * root edits and changes to breast projection require full construction.
   * A skeleton-only session without a native reference accepts a changed
   * bind only. Omit nativeFields to return to neutral in that session.
   */
  readonly nativeFields?: IAutoMovieHumanNativeFields;

  /**
   * Optional deterministic diagnostic sink receiving per-evaluation work
   * counters for this frame (#5154). When omitted, `evaluate` performs zero
   * extra diagnostic allocations or overhead.
   */
  readonly onDiagnostics?: (
    diagnostics: IHumanParametricShapeDiagnostics,
  ) => void;
}

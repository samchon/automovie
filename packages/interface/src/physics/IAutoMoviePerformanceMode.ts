import type { IAutoMoviePerformanceModeExaggerated } from "./IAutoMoviePerformanceModeExaggerated";
import type { IAutoMoviePerformanceModeKinematic } from "./IAutoMoviePerformanceModeKinematic";
import type { IAutoMoviePerformanceModeSimulated } from "./IAutoMoviePerformanceModeSimulated";

/**
 * A scene's physical performance policy or an explicit body override.
 *
 * ResolvePhysicalPerformanceMode selects the body override when present,
 * otherwise the scene policy, and returns an owned copy. It rejects unknown
 * modes and exaggerated factors outside their ranges or a blank reason.
 * Kinematic mode uses authored motion and geometric receipts; simulated modes
 * use bounded tracking and solver contacts. Multipliers are dimensionless.
 */
export type IAutoMoviePerformanceMode =
  | IAutoMoviePerformanceModeKinematic
  | IAutoMoviePerformanceModeSimulated
  | IAutoMoviePerformanceModeExaggerated;

/**
 * Injectable parameters controlling clearance-preserving proximal thigh
 * section separation across the bilateral median plane.
 *
 * Mathematical and anatomical basis:
 * - Each medial thigh contour is translated laterally along its local section
 *   breadth axis (`v`) wherever medial clearance falls below `clearanceMm`,
 *   preserving section width, depth, perimeter, and skeletal axis placement.
 * - The required offset curve is rectified through a C2 quartic upper envelope
 *   of `max(x, 0)` over `[-smoothingRadiusMm, +smoothingRadiusMm]` so the
 *   displaced surface remains twice differentiable into the distal thigh.
 *
 * Provisional status: `clearanceMm` and `smoothingRadiusMm` are geometric
 * regularization parameters (`ESTIMATE`); clinical soft-tissue compression and
 * posture-dependent adductor contact are not yet modeled.
 */
export interface IHumanThighSeparationParams {
  /**
   * Minimum per-thigh medial clearance from the median plane, mm (must be positive).
   *
   * @exclusiveMinimum 0
   */
  readonly clearanceMm: number;
  /**
   * Half-width of the C2 quartic positive rectifier transition, mm (must be positive).
   *
   * @exclusiveMinimum 0
   */
  readonly smoothingRadiusMm: number;
  /** Uniform angular samples around each section for coarse medial search (integer >= 8). */
  readonly angularSamples: number;
  /**
   * Bracketed minimum refinement tolerance in phase radians (must be positive).
   *
   * @exclusiveMinimum 0
   */
  readonly refinementTolerance: number;
}

/**
 * Fixed tolerances and distances shared by built observations.
 */
export const enum ObservationGeometry {
  /**
   * Numeric slack interpreted in each caller's units, including metres, doubled
   * square metres, and dimensionless determinant and normal comparisons.
   */
  Epsilon = 1e-6,

  /**
   * Standing eye height in metres, capped at half the space's height.
   */
  EyeHeightMeters = 1.6,

  /**
   * Boundary probe step and minimum centre-station aim distance, in metres.
   */
  ProbeMeters = 1e-3,

  /**
   * Least plan distance, in metres, between a station eye and an obstacle
   * standing through its height: Pascal Editor's interior eye clearance from a
   * tall piece, `const EYE_ITEM_CLEARANCE = 0.3` (`pascalorg/editor` at
   * `d1a23f1`, MIT License, Copyright (c) 2026 Pascal Group Inc.,
   * `packages/core/src/agent-operations/scene-view.ts#L1038`).
   */
  ObstacleClearanceMeters = 0.3,

  /**
   * Least plan distance, in metres, between a station eye and its space's
   * section boundary, so no eye stands in a wall: Pascal Editor's
   * `clearanceOf(outline, point) >= 0.25` (same file and revision, `#L1133`).
   */
  BoundaryClearanceMeters = 0.25,

  /**
   * The greatest fraction of the way from a corner or threshold toward the
   * anchor a station eye may stand, so the eye still reads from its corner or
   * its opening rather than from the middle: Pascal Editor keeps its corner
   * steps within `step <= toMiddle * 0.8` (same file and revision, `#L1130`).
   */
  ReachFraction = 0.8,
}

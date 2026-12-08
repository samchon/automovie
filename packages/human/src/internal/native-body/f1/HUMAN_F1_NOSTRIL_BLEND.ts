/**
 * F1 specimen parameter preset for columns round a nostril blend and rows
 * across it (`96 x 8` resolves the 1.25 mm rim roll smoothly while remaining
 * clear of the nose port band).
 *
 * Provisional status: single-specimen tessellation preset (`ESTIMATE`) rather
 * than curvature-adaptive column/row sizing derived from local rim radius.
 */
export const HUMAN_F1_NOSTRIL_BLEND: {
  readonly count: number;
  readonly rows: number;
} = {
  count: 96,
  rows: 8,
};

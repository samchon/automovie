/**
 * Figure 2 supplement 2D, Cervusnippon row: mean stride period, seconds.
 */
const STRIDE: number = 1.136111111111111;

/**
 * Figure 2 supplement 2C, fore stance percentage divided by 100.
 */
const FORE_DUTY: number = 0.7704956892177161;

/**
 * Figure 2 supplement 2C, hind stance percentage divided by 100.
 */
const HIND_DUTY: number = 0.7239413565500523;

/**
 * Figure 2 supplement 2B, camera-facing fore onset relative to ipsilateral
 * hind touchdown.
 */
const FORE_PHASE: number = 0.2589911698607351;

/**
 * Figure 2 supplement 2B, opposite fore onset on the same hind-referenced
 * clock.
 */
const OPPOSITE_FORE_PHASE: number = 0.7700624657146398;

export const DeerGaitData = {
  STRIDE,
  FORE_DUTY,
  HIND_DUTY,
  FORE_PHASE,
  OPPOSITE_FORE_PHASE,
} as const;

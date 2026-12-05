/**
 * Figure 2 supplement 2D, Bostaurus row: mean stride period, seconds.
 */
const STRIDE: number = 1.3083333333333333;

/**
 * Figure 2 supplement 2C, FLstanceduration percentage divided by 100.
 */
const FORE_DUTY: number = 0.7410615271441992;

/**
 * Figure 2 supplement 2C, HLstanceduration percentage divided by 100.
 */
const HIND_DUTY: number = 0.6880389797326112;

/**
 * Figure 2 supplement 2B, tFL percentage divided by 100, relative to
 * ipsilateral hind touchdown.
 */
const FORE_PHASE: number = 22.450064886615763 / 100;

/**
 * Figure 2 supplement 2B, tFLcontr percentage divided by 100, on the same
 * hind-referenced clock.
 */
const OPPOSITE_FORE_PHASE: number = 0.7169512028591289;

export const OxGaitData = {
  STRIDE,
  FORE_DUTY,
  HIND_DUTY,
  FORE_PHASE,
  OPPOSITE_FORE_PHASE,
} as const;

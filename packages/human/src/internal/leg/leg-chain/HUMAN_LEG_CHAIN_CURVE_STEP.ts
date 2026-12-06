import { HUMAN_LEG_CHAIN_STEP } from "./HUMAN_LEG_CHAIN_STEP";

/**
 * Station step of the rings' one-sided second differences, mm: ten section
 * steps, so the second difference stands well over the section's own rounding
 * and stays within the first millimetre past each ring.
 */
export const HUMAN_LEG_CHAIN_CURVE_STEP: number = 10 * HUMAN_LEG_CHAIN_STEP;

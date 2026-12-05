import { HUMAN_GAIT_MARCH } from "../HUMAN_GAIT_MARCH";

/**
 * Seconds between two blocks or ranks stepping off in turn: one step at the
 * drill's quick time, 60 over `HumanGait.MARCH.cadence` (provisional: the
 * drill books give the order, not the interval).
 */
export const INTERVAL: number = 60 / HUMAN_GAIT_MARCH.cadence;

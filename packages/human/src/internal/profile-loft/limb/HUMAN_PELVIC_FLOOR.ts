import { HUMAN_SKIN_JOINS } from "../HUMAN_SKIN_JOINS";

/**
 * Descent below the seat in units of the fitted thigh radius.
 *
 * The two stages of anterior support run over the first 30% and
 * from 35% to 75% of the hip round. ESTIMATE. The side disappears
 * into the thigh after 45 mm on a 93 mm radius.
 */
export const HUMAN_PELVIC_FLOOR = {
  first: 0.3 * HUMAN_SKIN_JOINS.hip.share,
  second: 0.35 * HUMAN_SKIN_JOINS.hip.share,
  supported: 0.75 * HUMAN_SKIN_JOINS.hip.share,
  buried: 0.48,
} as const;

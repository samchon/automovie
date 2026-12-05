import { HUMAN_ARM_PLANNED_PEAK } from "./HUMAN_ARM_PLANNED_PEAK";
import { HUMAN_ARM_PLANNED_SPACING } from "./HUMAN_ARM_PLANNED_SPACING";

/**
 * The least waypoints a second of a reach, a return or a hold: a site moving
 * as fast as a daily reach's peak travels at most `SPACING` between two of
 * them.
 */
export const HUMAN_ARM_PLANNED_LEAST: number = Math.ceil(
  HUMAN_ARM_PLANNED_PEAK / HUMAN_ARM_PLANNED_SPACING,
);

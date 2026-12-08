import { HUMAN_LEG_GIRTH_SHANK } from "./HUMAN_LEG_GIRTH_SHANK";

/**
 * The calf tape's site, a share of the shank from the knee centre: the shank
 * row the girth law reaches the calf tape at (ratio 1), the calf's maximum on
 * the references (0.335 to 0.345 of the shank). The gastrocnemius bellies
 * stand there, since they are what makes the calf's maximum.
 */
export const HUMAN_LEG_GIRTH_CALF_SITE: number = HUMAN_LEG_GIRTH_SHANK.find(
  (row: readonly [number, number]): boolean => row[1] === 1,
)![0];

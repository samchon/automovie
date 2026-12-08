import type { HumanGapReachMeasure as ReachMeasure } from "./HumanGapReachMeasure";

/**
 * The measures a handing gap reads: a reach's and the handover heights.
 */
export type HumanGapMeasure = ReachMeasure | "waistHeight" | "chestHeight";

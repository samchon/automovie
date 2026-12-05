import { preparePourLiquid } from "./preparePourLiquid";

/**
 * Prepares the liquid balance in millilitres from this pour's flow instants.
 * The reader's time is relative to the start of the matched plan. Transfer
 * is uniform from `flowStart` to `flowEnd`. The recipient takes only the
 * volume it has room for, and the rest is reported as spill. A `parameter`
 * refusal on `transferMl` asks for feasible authored volumes. A refusal on
 * `time` asks for the pour's ordered flow instants.
 */
export const prepareLiquid: typeof preparePourLiquid = preparePourLiquid;

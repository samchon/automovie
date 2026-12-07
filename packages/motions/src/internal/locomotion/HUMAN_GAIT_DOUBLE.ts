import type { IDOUBLEItem } from "./IDOUBLEItem";

/**
 * Double time: steps a minute and the step in metres. TC 3-21.5 gives 180
 * steps a minute; the 30-inch step of quick time is kept (unverified in the
 * current edition), which at that cadence is a jog's speed, so the body runs
 * it in the jog's gait.
 */
export const HUMAN_GAIT_DOUBLE: Readonly<IDOUBLEItem> = {
  cadence: 180,
  step: 0.762,
};

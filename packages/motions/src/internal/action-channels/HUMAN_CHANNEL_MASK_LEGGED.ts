import { humanChannelMask } from "./humanChannelMask";

/**
 * The mask of the channels that move the root, the trunk or a leg, which a leg
 * fit reads.
 */
export const HUMAN_CHANNEL_MASK_LEGGED: number = humanChannelMask([
  "root",
  "trunk",
  "leftLeg",
  "rightLeg",
]);

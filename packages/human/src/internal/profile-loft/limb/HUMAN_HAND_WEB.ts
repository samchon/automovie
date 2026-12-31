import { DIGIT_EXIT } from "../shared-topology/DIGIT_EXIT";

/**
 * ESTIMATE in each digit's own bone stations. The first cleft leaves
 * the interosseous pad before the thumb and index knuckles diverge.
 * The other webs leave the proximal pads together.
 */
export const HUMAN_HAND_WEB = {
  thumb: [0.65, 1.15],
  index: [0.75, 1.05],
  fingers: [1.1, DIGIT_EXIT],
} as const;

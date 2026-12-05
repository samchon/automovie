import { HUMAN_GAZE_EYES } from "./HUMAN_GAZE_EYES";
import { HUMAN_GAZE_HEAD } from "./HUMAN_GAZE_HEAD";
import { HUMAN_GAZE_TRUNK } from "./HUMAN_GAZE_TRUNK";
import type { IHumanGazeShares } from "./IHumanGazeShares";

/**
 * The shares this helper's own constants give, for readers that do not read
 * the defaults table.
 */
export const HUMAN_GAZE_SHARES: Readonly<IHumanGazeShares> = {
  eyes: HUMAN_GAZE_EYES,
  head: HUMAN_GAZE_HEAD.yaw,
  down: HUMAN_GAZE_HEAD.down,
  up: HUMAN_GAZE_HEAD.up,
  trunk: HUMAN_GAZE_TRUNK,
  thoracic: 0.6,
  lumbar: 0.4,
};

import type { IAutoMovieHumanFootWebLine } from "@automovie/interface";

import { HUMAN_FOOT_FAN_HANDOVER } from "./HUMAN_FOOT_FAN_HANDOVER";

/**
 * Half the hand-over window: HANDOVER of the yaw fan's stations.
 */
export function humanFootFanWindow(
  line: IAutoMovieHumanFootWebLine.IWebLine,
): number {
  return HUMAN_FOOT_FAN_HANDOVER * line.square;
}

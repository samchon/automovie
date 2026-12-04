import type { IAutoMovieHumanFootWebLine } from "@automovie/interface";

import { HANDOVER } from "./HANDOVER";

/*
 * Half the hand-over window: HANDOVER of the yaw fan's stations.
 */
export function window(line: IAutoMovieHumanFootWebLine.IWebLine): number {
  return HANDOVER * line.square;
}

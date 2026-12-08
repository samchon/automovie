import type { IAutoMovieHumanFootFrame } from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * The shaft's half breadth, mm.
 *
 * @param frame The foot's frame.
 * @param index Which toe, 0 for the hallux.
 */
export function humanFootToeShaftHalf(
  frame: IAutoMovieHumanFootFrame.IFrame,
  index: number,
): number {
  return 0.5 * HUMAN_FOOT_PRIOR_PRIOR.toes[index]!.breadth * frame.B;
}

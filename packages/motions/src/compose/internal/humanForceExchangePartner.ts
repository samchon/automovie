import type { IAutoMovieMotionHumanPerformerReader } from "@automovie/interface";

import type { IHumanForceExchangeStance } from "./IHumanForceExchangeStance";
import { humanForceExchangeStance } from "./humanForceExchangeStance";

/*
 * A partner's stance where the performance places it at a film second.
 */
export function humanForceExchangePartner(
  reader: IAutoMovieMotionHumanPerformerReader,
  seconds: number,
): IHumanForceExchangeStance {
  return humanForceExchangeStance(reader.body, reader.bones(seconds));
}

import type { IAutoMovieMotionHumanPerformerReader } from "@automovie/interface";

import type { IHumanForceExchangeStance } from "./IHumanForceExchangeStance";
import { prepareHumanForceExchangeStance } from "../../internal/force-exchange/prepareHumanForceExchangeStance";

/*
 * A partner's stance where the performance places it at a film second.
 */
export function prepareHumanForceExchangePartner(
  reader: IAutoMovieMotionHumanPerformerReader,
): (t: number) => IHumanForceExchangeStance {
  const stance: ReturnType<typeof prepareHumanForceExchangeStance> =
    prepareHumanForceExchangeStance(reader.body);
  const bones: ReturnType<IAutoMovieMotionHumanPerformerReader["prepareBones"]> =
    reader.prepareBones();
  return (t: number): IHumanForceExchangeStance => stance(bones(t));
}

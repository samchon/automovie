import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSheath,
} from "@automovie/interface";

import { sheatheProp } from "../sheatheProp";

/**
 * Seat a blade in a carrier and derive the line it is drawn and returned
 * along: a sword in its scabbard, a knife in its sheath.
 *
 * @throws {AutoMovieMotionHumanRefusal} `affordance` on `mouth`, `tip` or
 *   `handle` a prop lacks, or a tip off the blade's +Y: name one it has.
 *   `parameter` on `clearance` that is not positive, and on `blade` for one
 *   already worn, mounted, moving or fixed: give a free blade.
 */
export function sheathe(
  carrier: IAutoMovieMotionHumanProp,
  blade: IAutoMovieMotionHumanProp,
  params: IAutoMovieMotionHumanSheath.IParams,
): IAutoMovieMotionHumanSheath.IStaging {
  return sheatheProp(carrier, blade, params);
}

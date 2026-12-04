import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSheath,
} from "@automovie/interface";
import { sheatheProp } from "../sheatheProp";

/**
 * Seat a blade in a carrier and derive the line it is drawn and returned
 * along: a sword in its scabbard, a knife in its sheath.
 *
 * Use it to stage the two props, then draw and return the blade along the
 * carrier's own slider. The carrier may be worn or placed, upright or canted.
 * Use {@link hang} for where a worn carrier hangs.
 *
 * The seat is the mouth turned so the blade's +Y runs in; the entry lies out
 * along the mouth's +Y by the blade's reach and `clearance`. Skill and seed
 * change nothing.
 *
 * @param carrier The carrier, declaring the mouth.
 * @param blade The free blade, declaring its tip on its own +Y and its handle.
 * @param params The affordance ids and the drawn clearance, metres.
 * @returns The carrier with the seat, entry, slider and guide, the blade
 *   mounted on the seat, and the staged ids.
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

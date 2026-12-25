import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/**
 * What a pool cue measures where its author says nothing, metres.
 *
 * A pool cue is 58 in long, 2 in longer than McDermott's 56 in carom cues
 * (https://www.mcdermottcue.com/crms07.php), and Cuetec's AVID Proof Black
 * splits it in a butt and a shaft of 29 in each
 * (https://www.cuetec.com/products/avid-cues-and-shafts/avid-proof-series-cues/avid-proof-black-ltc/).
 * The joint, its collars and pin, the ferrule, the tip and the length over
 * which the shaft stays as thin as the tip are estimated.
 */
export const CUE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeCue.Shape, number>
> = {
  length: 58 * INCH,
  buttLength: 29 * INCH,
  joint: 0.0215,
  collar: 0.02,
  pin: 0.008,
  taper: 0.3,
  ferrule: 0.019,
  leather: 0.006,
};

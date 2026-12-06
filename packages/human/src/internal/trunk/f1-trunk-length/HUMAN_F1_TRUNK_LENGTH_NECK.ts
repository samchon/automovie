import type { AutoMovieHumanF1TrunkLength } from "../../../generation/AutoMovieHumanF1TrunkLength";
import { HUMAN_F1_TRUNK_LENGTH_BITRAGION } from "./HUMAN_F1_TRUNK_LENGTH_BITRAGION";


type INeck = AutoMovieHumanF1TrunkLength.INeck;

/**
 * F1's neck top. The menton is the station where the trunk's front extreme
 * leaves the throat for the chin, 703 mm between the knots at 696 and 716
 * (`docs/techniques/centres-and-paths.md`). The side stands 16 mm under
 * f1's lowest ear point (the helix, 771.2 mm at 81 degrees), so the ear and
 * its root ride the head. The back is the bitragion midpoint's level, where
 * the occiput turns out from the nape. The side's flat band spans the ear.
 * These are f1's readings and provisional estimates, not population values.
 */
export const HUMAN_F1_TRUNK_LENGTH_NECK: INeck = {
  front: 703,
  side: 755,
  back: HUMAN_F1_TRUNK_LENGTH_BITRAGION,
  flat: [(80 * Math.PI) / 180, (100 * Math.PI) / 180],
};

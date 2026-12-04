import type { AutoMovieHumanF1TrunkLength } from "../../../generation/AutoMovieHumanF1TrunkLength";

import { BITRAGION } from "./BITRAGION";

type INeck = AutoMovieHumanF1TrunkLength.INeck;

export const NECK: INeck = {
  front: 703,
  side: 755,
  back: BITRAGION,
  flat: [(80 * Math.PI) / 180, (100 * Math.PI) / 180],
};

import type { AutoMovieHumanSide } from "@automovie/interface";

import { prepareSeatedPairDepth } from "../seated-placement/prepareSeatedPairDepth";

/**
 * A foot's collisions to refuse: the trunk against its thigh, and its shin
 * against the other thigh.
 */
export interface IPair {
  side: AutoMovieHumanSide;
  depth: ReturnType<typeof prepareSeatedPairDepth>;
  crossed: ReturnType<typeof prepareSeatedPairDepth>;
}

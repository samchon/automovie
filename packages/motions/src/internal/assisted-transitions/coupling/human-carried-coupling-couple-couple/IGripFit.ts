import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import type {
  IHumanCarriedCouplingFitRead,
} from "../../placement/IHumanCarriedCouplingFitRead";

/**
 * A reachable placement and the grip its reach was checked against.
 */
export interface IGripFit {
  read: IHumanCarriedCouplingFitRead;
  held: readonly [
    AutoMovieHumanoidRegion | null,
    AutoMovieHumanoidRegion | null,
  ];
}

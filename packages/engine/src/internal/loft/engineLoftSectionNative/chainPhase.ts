import type { IAutoMovieLoftSectionPhase, IAutoMovieViewChain } from "@automovie/interface";

import type { Reader } from "./Reader";
import { met } from "./met";
import { towards } from "./towards";
import { polarPhase } from "./polarPhase";

/*
 * A chain's point and its first two phase derivatives on its ray reader's
 * direction.
 */
export function chainPhase(read: Reader): (phi: number) => IAutoMovieLoftSectionPhase {
  return (phi: number): IAutoMovieLoftSectionPhase => {
    const at: IAutoMovieViewChain.IReading = met(read, phi);
    return polarPhase(towards(at.point), [
      at.radial[0],
      at.radial[2],
      at.radial[5],
    ]);
  };
}

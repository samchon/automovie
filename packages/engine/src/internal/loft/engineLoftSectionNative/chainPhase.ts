import type {
  IAutoMovieLoftSectionPhase,
  IAutoMovieViewChain,
} from "@automovie/interface";

import type { Reader } from "./Reader";
import { met } from "./met";
import { polarPhase } from "./polarPhase";
import { towards } from "./towards";

/** Read a chain's point and two phase derivatives along its rays. */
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

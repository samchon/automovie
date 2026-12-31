import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import type { IFitProof } from "./IFitProof";
import type { INumberRates } from "./INumberRates";
import { SHORTER } from "./SHORTER";
import { lawVariation } from "./lawVariation";
import { numberRates } from "./numberRates";

/**
 * Bound what a coupling gives along the curves of its leaders, for the fit that writes it.
 *
 * @param curves The curve of each leader in their order, or `null` for one that stands.
 * @param still Value of every coordinate that stands.
 * @param open Receives both ends of what is written without a proof.
 */
export function boundLaw(
  rig: IAutoMovieResolvedRig,
  { coupling, follower, leaders }: ILedCoordinate,
  curves: readonly (IAutoMovieStagedCurve | null)[],
  still: Float64Array,
  open: IFitProof["open"],
): IFitProof {
  const rates = (start: number, end: number): Float64Array | null => {
    const known: Map<number, INumberRates> = new Map();
    for (const [slot, leader] of leaders.entries()) {
      const one: INumberRates | null = numberRates(curves[slot]!, still[leader]!, { start, end });
      if (one === null) return SHORTER;
      known.set(leader, one);
    }
    return lawVariation(
      rig,
      coupling,
      follower,
      (coordinate: number): INumberRates => known.get(coordinate)!,
      end - start,
    );
  };
  return { rates, open };
}

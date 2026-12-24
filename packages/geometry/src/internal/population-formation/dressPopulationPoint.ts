import type {
  IAutoMoviePopulationDressing,
  IAutoMovieVector3,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { IFormationDressingRatios } from "./IFormationDressingRatios";

/**
 * Move one member off the exact place of its layout, within the tolerance that
 * the layout states. The share of the tolerance is drawn from the seed and the
 * slot unless the caller has drawn it.
 */
export function dressPopulationPoint(
  seed: number,
  slot: number,
  dressing: IAutoMoviePopulationDressing | undefined,
  point: IAutoMovieVector3,
  ratios?: IFormationDressingRatios,
): IAutoMovieVector3 {
  if (dressing === undefined) return point;
  function deviation(
    salt: number,
    bound: number,
    ratio: number | undefined,
  ): number {
    return bound === 0
      ? 0
      : (ratio ?? seededValue(seed, slot, salt) * 2 - 1) * bound;
  }
  return {
    x: point.x + deviation(0x64726573, dressing.x, ratios?.x),
    y: point.y,
    z: point.z + deviation(0x73646570, dressing.z, ratios?.z),
  };
}

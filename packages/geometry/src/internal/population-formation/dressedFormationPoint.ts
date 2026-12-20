import type {
  IAutoMovieFormationLayout,
  IAutoMovieFormationPlacement,
} from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import type { IFormationDressingRatios } from "./IFormationDressingRatios";
import type { ILocalFormationPoint } from "./ILocalFormationPoint";

/**
 * Offset one slot by its layout's dressing tolerance, deterministically.
 *
 * Formed layouts place members on exact geometry, which reads as one figure
 * repeated on a grid rather than as troops holding a line. `dressing` states
 * how far a member may stand off its slot, and the deviation is drawn from the
 * formation seed and the slot index, the same machinery `scatter` placement and
 * `motionPhase` already use. Nothing is stored per member: the same design
 * regenerates the same crowd on every machine and every run. A layout without
 * `dressing`, or with both tolerances at zero, returns the exact point.
 */
export function dressedFormationPoint(
  formation: IAutoMovieFormationPlacement,
  slot: number,
  layout: Exclude<IAutoMovieFormationLayout, { kind: "scatter" }>,
  point: ILocalFormationPoint,
  ratios?: IFormationDressingRatios,
): ILocalFormationPoint {
  const dressing: IFormationDressingRatios | undefined = layout.dressing;
  if (dressing === undefined) return point;
  function deviation(
    salt: number,
    bound: number,
    ratio: number | undefined,
  ): number {
    return bound === 0
      ? 0
      : (ratio ?? (seededValue(formation.seed, slot, salt) * 2 - 1)) * bound;
  }
  return {
    x: point.x + deviation(0x64726573, dressing.lateral, ratios?.lateral),
    z: point.z + deviation(0x73646570, dressing.depth, ratios?.depth),
  };
}

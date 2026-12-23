import type {
  IAutoMovieHingedArmSpan,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
} from "@automovie/interface";

import { nestedCoordinateRounding } from "../../scalar-arithmetic/nestedCoordinateRounding";
import type { IHingedSwivelBranchStops } from "./IHingedSwivelBranchStops";

export function prepareHingedSwivelBranchStops(
  source: IAutoMovieHingedArmSpan.ISpan,
): IHingedSwivelBranchStops {
  const fixed: IAutoMovieHingedArmSpan.IGeometry | null = source.geometry;
  if (!source.valid || fixed === null) return (): null => null;
  const { k, alpha, beta, span, phase }: IAutoMovieHingedArmSpan.IGeometry =
    fixed;
  function squared(theta: number): number {
    return k + alpha * Math.cos(theta) + beta * Math.sin(theta);
  }

  // The extended branch is the rest angle wherever its computed span is the
  // maximum's: the hinge angles between them are equal maxima, and the
  // least articulation among them is the rest.
  const extended: number = squared(0) === squared(phase) ? 0 : phase;
  // A goal at the root gives no direction to aim in.
  const rounding: number = nestedCoordinateRounding(Math.sqrt(k + span));
  return (
    distance: number,
    range: IAutoMovieHingedChainGeometry["range"],
  ): IAutoMovieHingedArmSwivel.IStop[] | null => {
    if (distance <= rounding) return null;
    const ratio: number = (distance * distance - k) / span;
    const thetas: number[] =
      ratio >= 1
        ? [extended]
        : ratio <= -1
          ? [phase + Math.PI]
          : [phase + Math.acos(ratio), phase - Math.acos(ratio)];
    const outside: boolean = ratio >= 1 || ratio <= -1;
    function short(theta: number): number {
      return Math.abs(Math.sqrt(Math.max(0, squared(theta))) - distance);
    }
    return thetas.map((theta: number): IAutoMovieHingedArmSwivel.IStop => {
      if (range === undefined)
        return { theta, shortfall: outside ? short(theta) : 0 };
      const centre: number = (range.min + range.max) / 2;
      const wrapped: number =
        theta - 2 * Math.PI * Math.round((theta - centre) / (2 * Math.PI));
      const legal: number = Math.min(range.max, Math.max(range.min, wrapped));
      return {
        theta: legal,
        shortfall: legal === wrapped && !outside ? 0 : short(legal),
      };
    });
  };
}

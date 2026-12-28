import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

const { times } = MEASURE;

/** Estimated density of ball, powder and paper over the whole cartridge, kg/m³. */
const FILLED: number = 2650;

/**
 * A paper cartridge upright on its ball end at the origin, its powder end on top.
 *
 * @param diameter Its diameter, metres.
 * @param length Its length, metres.
 */
export function projectileCartridge(
  diameter: Measure,
  length: Measure,
): Required<Pick<IObjectPart, "pieces" | "sites">> {
  const radius: Measure = times(0.5, diameter);
  const middle: IObjectPart.Point = [0, times(0.5, length), 0];
  return {
    pieces: {
      paper: rodPiece(radius, length, { matter: "paper", kgPerM3: FILLED, at: middle }),
    },
    sites: {
      grip: {
        ...bodyGrip(middle, "y-z", length, radius, { matter: "paper" }),
        holds: { turnX: { type: "open" } },
      },
      end: { at: [0, length, 0], surface: { type: "round", radius }, matter: "paper" },
    },
  };
}

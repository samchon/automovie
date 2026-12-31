import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { RateBound } from "../mass-movement/RateBound";
import { SHORTER } from "./SHORTER";
import { multiplyVariation } from "./multiplyVariation";
import { shiftRates } from "./shiftRates";

/**
 * Bound what `carryKnot` writes: a place or an attitude that is stated in a moving frame, in the axes in
 * which the frame itself is given.
 *
 * @param frame Bounds of the frame over the part.
 * @param own Greatest length of the stated numbers and of their first to fourth rate over it.
 */
export function carryVariation(
  kind: IAutoMovieStagedCurve["kind"],
  frame: RateBound,
  own: Float64Array,
): Float64Array | null {
  if (frame === null) return null;
  if (frame === "shorter") return SHORTER;
  return kind === "place" ? shiftRates(frame, own).place : multiplyVariation(frame.turn, own);
}

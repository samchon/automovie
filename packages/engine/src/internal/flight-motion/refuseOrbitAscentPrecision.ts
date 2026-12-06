import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";

/** Report an event or state that cannot be represented on the ascent clock. */
export function refuseOrbitAscentPrecision(axis: string, value: number): IAutoMovieEngineRefusal<"precision"> {
  return refuseKernel(
    "precision",
    axis,
    value,
    "choose a representable clock, mass or thrust scale",
  );
}

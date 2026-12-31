import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { PartMeasure } from "./PartMeasure";

/**
 * Declare the offsets of a bar in the median plane.
 *
 * The clinical angle continues past 180 degrees for a bar pointing down and back.
 * A horizontal bar pointing back has a lean of -90 degrees.
 */
export function barTowards(
  bars: IQuadrupedFigure.IBars,
  name: string,
  up: PartMeasure,
  forward: PartMeasure,
  unit: "m" | "" = "",
): Readonly<Record<"lean" | "length", PartMeasure>> {
  const run: string = `${name}Up`;
  const rise: string = `${name}Forward`;
  const angle: string = `${name}Inclination`;
  const length: string = `${name}Distance`;
  bars.units[length] = unit;
  bars.units[rise] = unit;
  bars.units[run] = unit;
  bars.units[angle] = "degrees";
  bars.bindings[run] = up;
  bars.bindings[rise] = forward;
  bars.laws[angle] = { type: "inclination", run, rise };
  bars.laws[length] = { type: "distance", offsets: [run, rise] };
  const direction: IAutoMovieModelDeclaration.IQuantity = { dimension: angle };
  return {
    lean: MEASURE.plus(direction, MEASURE.times(360, { operator: ">", left: -90, right: direction })),
    length: { dimension: length },
  };
}

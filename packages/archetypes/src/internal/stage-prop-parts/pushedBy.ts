import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration } from "@automovie/interface";

import { MEASURE } from "../authored-measures/MEASURE";

/**
 * A push of one move of a part against another, such as a lever that lays a hammer back.
 *
 * What is pushed is never behind the stroke of what pushes it, and it may stay ahead when that
 * goes back. Both strokes run evenly from 0 and end together.
 *
 * @param pushed The move that is pushed, and its whole stroke.
 * @param by The move that pushes, and its whole stroke.
 */
export function pushedBy(
  pushed: { readonly of: string; readonly stroke: number },
  by: { readonly of: string; readonly stroke: number },
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string> {
  return {
    type: "sum",
    id: `${pushed.of}Push`,
    terms: [
      { coordinate: { of: pushed.of }, factor: 1 },
      { coordinate: { of: by.of }, factor: MEASURE.times(-1, MEASURE.over(pushed.stroke, by.stroke)) },
    ],
    range: { least: 0, most: pushed.stroke },
  };
}

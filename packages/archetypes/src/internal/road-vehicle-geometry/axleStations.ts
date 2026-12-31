import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/** Wheelset stations in public rear-to-front order, relative to the truck pivot. */
export function axleStations(
  wheelbase: number,
  stations?: readonly number[],
): readonly IAutoMovieModelDeclaration.IExpression<never>[] {
  if (stations === undefined)
    return [scaled<never>(-0.5, wheelbase), scaled<never>(0.5, wheelbase)];
  return stations.map((_, index) => ({
    function: "ordered",
    by: stations,
    values: stations,
    index,
  }));
}

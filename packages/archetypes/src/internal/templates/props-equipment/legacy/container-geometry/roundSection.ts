import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../../primitives/shapes/AutoMovieArchetypeSketch";

/** A full circle in the section plane, starting on the positive first axis. */
export function roundSection<D extends string>(
  station: IAutoMovieModelDeclaration.IExpression<D>,
  radius: IAutoMovieModelDeclaration.IExpression<D>,
): AutoMovieArchetypeSketch.ISection<D> {
  return AutoMovieArchetypeSketch.section(station, [
    { center: { x: 0, y: 0 }, radii: { x: radius, y: radius }, from: 0, to: 360 },
  ]);
}

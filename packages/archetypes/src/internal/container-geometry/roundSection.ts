import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";

/** Cardinal points and the four diagonals of a turned section in the XZ plane. */
export function roundSection<D extends string>(
  station: IAutoMovieModelDeclaration.IExpression<D>,
  radius: IAutoMovieModelDeclaration.IExpression<D>,
): Sketch.ISection<D> {
  const opposite = scaled(-1, radius);
  const diagonal = scaled(Math.SQRT1_2, radius);
  const reverse = scaled(-Math.SQRT1_2, radius);
  return Sketch.section(station, [
    { point: [radius, 0] },
    { point: [diagonal, diagonal] },
    { point: [0, radius] },
    { point: [reverse, diagonal] },
    { point: [opposite, 0] },
    { point: [reverse, reverse] },
    { point: [0, opposite] },
    { point: [diagonal, reverse] },
  ]);
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

type Length<D extends string> = IAutoMovieModelDeclaration.IExpression<D>;

/** Both walls follow the same bow, with matching sections at rest and under load. */
export function stretcherCanvas<D extends string>(
  length: Length<D>,
  width: Length<D>,
  thickness: Length<D>,
  drop: Length<D>,
) {
  const west = scaled(-0.5, width);
  const east = scaled(0.5, width);
  const hang = { bow: { x: 0, y: scaled(-1, drop) }, segments: 8 };
  return {
    type: "extrusion",
    depth: length,
    outer: [
      { x: west, y: 0 },
      hang,
      { x: east, y: 0 },
      { x: east, y: thickness },
      hang,
      { x: west, y: thickness },
    ],
  } as const;
}

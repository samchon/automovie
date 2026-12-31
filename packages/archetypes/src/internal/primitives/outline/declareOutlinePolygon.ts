import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A regular polygon of equal flats around its circle, with one flat toward `-Y`. */
export function declareOutlinePolygon(input: AutoMovieArchetypeOutline.IPolygon): AutoMovieArchetypeOutline.Ring {
  const middle = input.middle;
  const center: { readonly x: M; readonly y: M } =
    middle === undefined ? { x: 0, y: 0 } : { x: middle[0], y: middle[1] };
  const apothem: M = AutoMovieArchetypeMeasure.product([0.5, input.across]);
  const from: M = AutoMovieArchetypeMeasure.difference(-90, AutoMovieArchetypeMeasure.ratio(180, input.sides));
  const to: M = AutoMovieArchetypeMeasure.sum([from, 360]);
  return [
    {
      center,
      radii: { x: apothem, y: apothem },
      from,
      to,
      segments: input.sides,
      touch: "face",
    },
  ];
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A ring whose sides touch its circle, so the whole circle stays free. */
export function declareOutlineBore(input: AutoMovieArchetypeOutline.IBore): AutoMovieArchetypeOutline.Ring {
  const middle = input.middle;
  const center: { readonly x: M; readonly y: M } =
    middle === undefined ? { x: 0, y: 0 } : { x: middle[0], y: middle[1] };
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, input.diameter]);
  return [
    {
      center,
      radii: { x: radius, y: radius },
      from: 0,
      to: 360,
      touch: "face",
    },
  ];
}

import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A ring whose corners lie on an ellipse. */
export function declareOutlineOval(input: AutoMovieArchetypeOutline.IOval): AutoMovieArchetypeOutline.Ring {
  const middle = input.middle;
  const center: { readonly x: M; readonly y: M } =
    middle === undefined ? { x: 0, y: 0 } : { x: middle[0], y: middle[1] };
  return [
    {
      center,
      radii: {
        x: AutoMovieArchetypeMeasure.product([0.5, input.width]),
        y: AutoMovieArchetypeMeasure.product([0.5, input.height]),
      },
      from: 0,
      to: 360,
    },
  ];
}

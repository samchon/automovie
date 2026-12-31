import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A ring entry along part of an ellipse. */
export function declareOutlineArc(input: AutoMovieArchetypeOutline.IArc): AutoMovieArchetypeOutline.Ring {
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
      from: input.from,
      to: input.to,
      ...(input.segments === undefined ? {} : { segments: input.segments }),
      ...(input.touch === undefined ? {} : { touch: input.touch }),
    },
  ];
}

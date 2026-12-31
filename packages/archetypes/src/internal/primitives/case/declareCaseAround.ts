import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeExtrusion,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeCase } from "../../../primitives/shapes/AutoMovieArchetypeCase";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A wall along any planar outline, extruded along Z and reaching inward. */
export function declareCaseAround(input: AutoMovieArchetypeCase.IAround): IAutoMoviePartLeaf {
  const half: M = AutoMovieArchetypeMeasure.product([0.5, input.height]);
  const back: M = AutoMovieArchetypeMeasure.product([-1, half]);
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeExtrusion, string> = {
    type: "extrusion",
    outer: input.outline,
    wall: { thickness: input.wall },
    depth: input.height,
  };
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    back: {
      frame: { type: "facing", xyz: [0, 0, back], out: [0, 0, -1], along: [1, 0, 0] },
      accepts: "support",
    },
    front: {
      frame: { type: "facing", xyz: [0, 0, half], out: [0, 0, 1], along: [1, 0, 0] },
      accepts: "support",
    },
    base: input.by === "front"
      ? {
          frame: { type: "facing", xyz: [0, 0, half], out: [0, 0, -1], along: [1, 0, 0] },
          accepts: "both",
        }
      : {
          frame: { type: "facing", xyz: [0, 0, back], out: [0, 0, 1], along: [1, 0, 0] },
          accepts: "both",
        },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}

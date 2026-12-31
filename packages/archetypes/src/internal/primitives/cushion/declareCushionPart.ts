import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeCushion } from "../../../primitives/media/AutoMovieArchetypeCushion";

type Expression = IAutoMovieModelDeclaration.IExpression<string>;

/** A yielding block with its base below and its pressed face above. */
export function declareCushionPart(input: AutoMovieArchetypeCushion.IInput): IAutoMoviePartLeaf {
  const top: Expression = AutoMovieArchetypeMeasure.product([0.5, input.height]);
  const bottom: Expression = AutoMovieArchetypeMeasure.product([-0.5, input.height]);
  const rest = AutoMovieArchetypeContact.of({
    frame: {
      type: "facing",
      xyz: [0, bottom, 0],
      out: [0, -1, 0],
      along: [1, 0, 0],
    },
    shape: { type: "pad", width: input.width, depth: input.depth },
  });
  const pressed = AutoMovieArchetypeContact.of({
    frame: {
      type: "facing",
      xyz: [0, top, 0],
      out: [0, 1, 0],
      along: [1, 0, 0],
    },
    shape: { type: "pad", width: input.width, depth: input.depth },
  });
  return AutoMovieArchetypePart.leaf({
    element: {
      ...input.matter,
      shape: {
        type: "box",
        width: input.width,
        height: input.height,
        depth: input.depth,
      },
    },
    ports: {
      base: {
        frame: {
          type: "facing",
          xyz: [0, bottom, 0],
          out: [0, 1, 0],
          along: [1, 0, 0],
        },
        accepts: "both",
      },
    },
    sites: { rest, top: pressed },
    yields: input.yields,
    drawing: input.drawing !== undefined
      ? input.drawing
      : AutoMovieArchetypeFinish.eased({ edge: input.round }),
  });
}

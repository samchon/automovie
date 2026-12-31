import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeCord } from "../../../primitives/media/AutoMovieArchetypeCord";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { cordPointOf } from "./cordPointOf";
import { cordPoints } from "./cordPoints";

/** A flat cord through local points or anchors, with a port at either end. */
export function declareCordFlat(input: AutoMovieArchetypeCord.IFlatInput): IAutoMoviePartLeaf {
  const { points, ports } = cordPoints(input.points);
  return AutoMovieArchetypePart.leaf({
    element: {
      ...input.matter,
      shape: {
        type: "path",
        points,
        section: {
          width: input.width,
          thickness: input.thickness,
          across: cordPointOf(input.across),
        },
      },
    },
    ports,
    yields: input.yields,
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}

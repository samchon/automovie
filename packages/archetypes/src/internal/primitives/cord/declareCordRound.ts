import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeCord } from "../../../primitives/media/AutoMovieArchetypeCord";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { cordPoints } from "./cordPoints";

/** A round cord through local points or anchors, with a port at either end. */
export function declareCordRound(input: AutoMovieArchetypeCord.IRoundInput): IAutoMoviePartLeaf {
  const { points, ports } = cordPoints(input.points);
  return AutoMovieArchetypePart.leaf({
    element: {
      ...input.matter,
      shape: {
        type: "path",
        points,
        radius: input.radius,
      },
    },
    ports,
    yields: input.yields,
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}

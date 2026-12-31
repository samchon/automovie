import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { barStrutShape } from "./barStrutShape";

/** A straight bar whose nominal ends terminate on named sibling surfaces. */
export function declareBarSpanBetweenSurfaces(
  input: AutoMovieArchetypeBar.ISpanBetweenSurfaces,
): IAutoMoviePartLeaf {
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      accepts: "both",
    },
    from: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      project: { type: "along", fraction: 0 },
      accepts: "support",
    },
    to: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      project: { type: "along", fraction: 1 },
      accepts: "support",
    },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape: barStrutShape(input) },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}

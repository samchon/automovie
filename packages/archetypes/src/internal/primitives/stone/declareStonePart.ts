import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeStone } from "../../../primitives/shapes/AutoMovieArchetypeStone";

/** An irregular stone solid with a base port at the middle of its flat bottom. */
export function declareStonePart(input: AutoMovieArchetypeStone.IPart): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "stone",
    diameter: input.diameter,
    ...(input.height === undefined ? {} : { height: input.height }),
    ...(input.breadth === undefined ? {} : { breadth: input.breadth }),
    ...(input.corners === undefined ? {} : { corners: input.corners }),
    seed: input.seed,
  };
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      accepts: "both",
    },
  };
  return {
    type: "leaf",
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  };
}

import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeCluster } from "../../../primitives/shapes/AutoMovieArchetypeCluster";

/** A leaf whose pattern scatters copies by a seed. */
export function declareClusterLoose(input: AutoMovieArchetypeCluster.ILooseInput): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "pattern",
    element: input.element,
    rule: { ...input.rule, type: "scatter" },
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

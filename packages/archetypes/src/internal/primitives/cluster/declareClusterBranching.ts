import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeCluster } from "../../../primitives/shapes/AutoMovieArchetypeCluster";

/** A leaf whose solid pattern grows copies along branching limbs. */
export function declareClusterBranching(input: AutoMovieArchetypeCluster.IBranchingInput): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "pattern",
    element: input.element,
    rule: { ...input.rule, type: "growth" },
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

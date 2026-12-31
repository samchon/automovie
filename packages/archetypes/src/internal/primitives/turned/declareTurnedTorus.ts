import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

/** A torus about local Y with its base frame at the ring middle. */
export function declareTurnedTorus(input: AutoMovieArchetypeTurned.ITorusInput): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "torus",
    radius: input.radius,
    tube: input.tube,
    ...(input.sides === undefined ? {} : { sides: input.sides }),
    ...(input.segments === undefined ? {} : { segments: input.segments }),
    ...(input.arc === undefined ? {} : { arc: input.arc }),
    ...(input.radii === undefined ? {} : { radii: input.radii }),
    ...(input.round === undefined ? {} : { round: input.round }),
    ...(input.winds === undefined
      ? {}
      : {
          winds: {
            turns: input.winds.turns,
            length: input.winds.length,
            ...(input.winds.after === undefined ? {} : { after: input.winds.after }),
          },
        }),
  };
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      accepts: "both",
    },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}

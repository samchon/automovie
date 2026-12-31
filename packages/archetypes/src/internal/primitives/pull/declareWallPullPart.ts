import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { AutoMovieArchetypePull } from "../../../primitives/media/AutoMovieArchetypePull";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { pullPointOf } from "./pullPointOf";

/** A pull span whose first and last nominal points terminate on curved wall surfaces. */
export function declareWallPullPart(input: AutoMovieArchetypePull.IWallInput): IAutoMoviePartLeaf {
  const points: readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelPoint,
    string
  >[] = input.points.map((point) => pullPointOf(point));
  const grip = AutoMovieArchetypeContact.of({
    frame: input.grip.frame,
    shape: {
      type: "grip",
      length: input.grip.length,
      radius: input.grip.radius ?? input.radius,
    },
  });
  return AutoMovieArchetypePart.leaf({
    element: {
      ...input.matter,
      shape: {
        type: "path",
        points,
        radius: input.radius,
        surfaceEnds: input.surfaceEnds,
      },
    },
    ports: {
      base: {
        frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
        accepts: "both",
      },
    },
    sites: { grip },
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}

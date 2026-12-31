import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeHoop } from "../../../primitives/shapes/AutoMovieArchetypeHoop";

/** An arc of a hoop around the leaf's -Z axis, with ports placed by its arc projection. */
export function declareHoopArc(input: AutoMovieArchetypeHoop.IArcInput): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "path",
    radius: input.tube,
    points: [
      {
        center: { x: 0, y: 0 },
        radii: { x: input.radius, y: input.radius },
        from: input.from,
        to: input.to,
      },
    ],
  };
  const base: AutoMovieArchetypeContact.Site["frame"] = {
    type: "turns",
    xyz: [0, 0, 0],
    turns: [{ axis: "x", degrees: -90 }],
  };
  const identity: AutoMovieArchetypeContact.Site["frame"] = {
    type: "turns",
    xyz: [0, 0, 0],
    turns: [],
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports: {
      base: { frame: base, accepts: "both" },
      start: {
        frame: identity,
        project: { type: "arc", arc: 0, angle: input.from },
        accepts: "support",
      },
      end: {
        frame: identity,
        project: { type: "arc", arc: 0, angle: input.to },
        accepts: "support",
      },
    },
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}

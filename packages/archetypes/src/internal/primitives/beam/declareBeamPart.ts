import type {
  IAutoMovieModelDeclaration,
  IAutoMovieMotionBranch,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeBeam } from "../../../primitives/media/AutoMovieArchetypeBeam";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type BoundBranch = IAutoMovieModelDeclaration.IBind<
  IAutoMovieMotionBranch,
  string
>;

/** A tapered round beam solid with its wind branch published under the leaf itself. */
export function declareBeamPart(input: AutoMovieArchetypeBeam.IInput): IAutoMoviePartLeaf {
  const tip: IAutoMovieModelDeclaration.IExpression<string> =
    input.tip ?? input.radius;
  const solid: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: input.radius },
      { y: input.length, radius: tip },
    ],
    matter: {
      ...input.matter,
      weight: input.massKg === undefined
        ? { type: "density", kgPerM3: input.density }
        : { type: "measured", kg: input.massKg },
    },
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
  const branch: BoundBranch = {
    length: input.length,
    radius: input.radius,
    tip,
    stiffness: input.stiffness,
    density: input.density,
    leaves: input.leaves ?? 0,
    ...(input.drag !== undefined ? { drag: input.drag } : {}),
    damping: input.damping,
  };
  return AutoMovieArchetypePart.leaf({
    element: solid.element,
    ports: solid.ports,
    ...(solid.sites !== undefined ? { sites: solid.sites } : {}),
    ...(solid.drawing !== undefined ? { drawing: solid.drawing } : {}),
    stems: { ".": branch },
  });
}

import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeExtrusion,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A plate extruded from its outline along Z, with a mount on its back or front face. */
export function declarePlatePart(input: AutoMovieArchetypePlate.IPart): IAutoMoviePartLeaf {
  const half: M = AutoMovieArchetypeMeasure.product([0.5, input.thickness]);
  const back: M = AutoMovieArchetypeMeasure.product([-1, half]);
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeExtrusion, string> = {
    type: "extrusion",
    outer: input.outline,
    depth: input.thickness,
    ...(input.holes === undefined ? {} : { holes: input.holes }),
    ...(input.rectangularHoles === undefined ? {} : { rectangularHoles: input.rectangularHoles }),
    ...(input.holeGrid === undefined ? {} : { holeGrid: input.holeGrid }),
    ...(input.edge === undefined ? {} : { edge: input.edge }),
  };
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    back: {
      frame: { type: "facing", xyz: [0, 0, back], out: [0, 0, -1], along: [1, 0, 0] },
      accepts: "support",
    },
    front: {
      frame: { type: "facing", xyz: [0, 0, half], out: [0, 0, 1], along: [1, 0, 0] },
      accepts: "support",
    },
    base: input.by === "front"
      ? {
          frame: { type: "facing", xyz: [0, 0, half], out: [0, 0, -1], along: [1, 0, 0] },
          accepts: "both",
        }
      : {
          frame: { type: "facing", xyz: [0, 0, back], out: [0, 0, 1], along: [1, 0, 0] },
          accepts: "both",
        },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}

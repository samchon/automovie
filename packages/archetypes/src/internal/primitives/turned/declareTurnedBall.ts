import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

/** A sphere about the part origin with bottom, top and selectable mount ports. */
export function declareTurnedBall(input: AutoMovieArchetypeTurned.IBallInput): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "sphere",
    radius: input.radius,
  };
  const down: IAutoMovieModelDeclaration.IExpression<string> = AutoMovieArchetypeMeasure.difference(0, input.radius);
  const baseY: IAutoMovieModelDeclaration.IExpression<string> =
    input.by === "top" ? input.radius : input.by === "middle" ? 0 : down;
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: {
        type: "turns",
        xyz: [0, baseY, 0],
        turns: input.by === "top" ? [{ axis: "x", degrees: 180 }] : [],
      },
      accepts: "both",
    },
    bottom: {
      frame: {
        type: "turns",
        xyz: [0, down, 0],
        turns: [{ axis: "x", degrees: 180 }],
      },
      accepts: "support",
    },
    top: {
      frame: { type: "turns", xyz: [0, input.radius, 0], turns: [] },
      accepts: "support",
    },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}

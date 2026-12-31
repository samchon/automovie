import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A cone with base at `+height/2`, apex at `-height/2` and aligned station ports. */
export function declareTurnedCone(input: AutoMovieArchetypeTurned.IConeInput): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "cone",
    radius: input.radius,
    height: input.height,
  };
  const half: M = AutoMovieArchetypeMeasure.product([0.5, input.height]);
  const apex: M = AutoMovieArchetypeMeasure.product([-1, half]);
  const flip = [{ axis: "x" as const, degrees: 180 }];
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: input.by === "middle"
        ? { type: "turns", xyz: [0, 0, 0], turns: [] }
        : input.by === "apex"
          ? { type: "turns", xyz: [0, apex, 0], turns: [] }
          : { type: "turns", xyz: [0, half, 0], turns: flip },
      accepts: "both",
    },
    bottom: {
      frame: { type: "turns", xyz: [0, apex, 0], turns: flip },
      accepts: "support",
    },
    top: {
      frame: { type: "turns", xyz: [0, half, 0], turns: [] },
      accepts: "support",
    },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}

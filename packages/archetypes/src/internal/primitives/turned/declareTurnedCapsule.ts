import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A capsule about local Y with pole ports and a selectable mount. */
export function declareTurnedCapsule(input: AutoMovieArchetypeTurned.ICapsuleInput): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "capsule",
    radius: input.radius,
    height: input.height,
    ...(input.deviation === undefined ? {} : { deviation: input.deviation }),
  };
  const half: M = AutoMovieArchetypeMeasure.product([0.5, input.height]);
  const high: M = AutoMovieArchetypeMeasure.sum([half, input.radius]);
  const low: M = AutoMovieArchetypeMeasure.product([-1, high]);
  const flip = [{ axis: "x" as const, degrees: 180 }];
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: input.by === "middle"
        ? { type: "turns", xyz: [0, 0, 0], turns: [] }
        : input.by === "top"
          ? { type: "turns", xyz: [0, high, 0], turns: flip }
          : { type: "turns", xyz: [0, low, 0], turns: [] },
      accepts: "both",
    },
    bottom: {
      frame: { type: "turns", xyz: [0, low, 0], turns: flip },
      accepts: "support",
    },
    top: {
      frame: { type: "turns", xyz: [0, high, 0], turns: [] },
      accepts: "support",
    },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}

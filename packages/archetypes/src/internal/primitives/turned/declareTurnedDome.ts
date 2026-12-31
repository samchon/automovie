import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** An ellipsoidal dome wall centred on the origin with lower, upper and mount ports. */
export function declareTurnedDome(input: AutoMovieArchetypeTurned.IDomeInput): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "dome",
    radii: input.radii,
    wall: input.wall,
    latitude: input.latitude,
    ...(input.arc === undefined ? {} : { arc: input.arc }),
    ...(input.latitudes === undefined ? {} : { latitudes: input.latitudes }),
    ...(input.longitudes === undefined ? {} : { longitudes: input.longitudes }),
    ...(input.touch === undefined ? {} : { touch: input.touch }),
  };
  const sin = (angle: M): M => ({ function: "sin", of: angle });
  const lower: M = AutoMovieArchetypeMeasure.product([input.radii.y, sin(input.latitude.from)]);
  const upper: M = AutoMovieArchetypeMeasure.product([input.radii.y, sin(input.latitude.to)]);
  const flip = [{ axis: "x" as const, degrees: 180 }];
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: input.by === "middle"
        ? { type: "turns", xyz: [0, 0, 0], turns: [] }
        : input.by === "top"
          ? { type: "turns", xyz: [0, upper, 0], turns: flip }
          : { type: "turns", xyz: [0, lower, 0], turns: [] },
      accepts: "both",
    },
    bottom: {
      frame: { type: "turns", xyz: [0, lower, 0], turns: flip },
      accepts: "support",
    },
    top: {
      frame: { type: "turns", xyz: [0, upper, 0], turns: [] },
      accepts: "support",
    },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}

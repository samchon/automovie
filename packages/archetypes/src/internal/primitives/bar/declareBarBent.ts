import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { pointOf } from "./pointOf";

/** A bar bent through local points, round or of flat rectangular section, with filleted corners. */
export function declareBarBent(input: AutoMovieArchetypeBar.IBentInput): IAutoMoviePartLeaf {
  const points: readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieVector3,
    string
  >[] = input.points.map((point) => pointOf(point));
  const bendRadius = input.bendRadius === undefined ? {} : { bendRadius: input.bendRadius };
  const isFlat = (bar: AutoMovieArchetypeBar.IBentInput): bar is AutoMovieArchetypeBar.IBentFlat =>
    bar.section !== undefined;
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> =
    isFlat(input)
      ? {
          type: "path",
          points,
          section: {
            width: input.section.width,
            thickness: input.section.thickness,
            across: pointOf(input.section.across),
          },
          ...bendRadius,
        }
      : {
          type: "path",
          points,
          radius: input.radius,
          ...(input.bore !== undefined ? { inner: input.bore } : {}),
          ...bendRadius,
        };
  const ports: Record<string, IAutoMoviePartLeaf.IPort> = {
    base: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      accepts: "both",
    },
  };
  if (input.points.length > 0) {
    ports.start = {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      project: { type: "along", fraction: 0 },
      accepts: "support",
    };
    ports.end = {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      project: { type: "along", fraction: 1 },
      accepts: "support",
    };
  }
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}

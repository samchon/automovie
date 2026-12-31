import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeStrut,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import { pointOf } from "./pointOf";

type End = AutoMovieArchetypePlate.IBetween["from"];
type Point = NonNullable<AutoMovieArchetypePlate.IBetween["across"]>;

/** A flat board along the line between two local points or anchors with aligned end ports. */
export function declarePlateBetween(input: AutoMovieArchetypePlate.IBetween): IAutoMoviePartLeaf {
  const isAnchor = (
    end: End,
  ): end is IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string> =>
    "part" in end;
  const anchorOf = (
    end: End,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string> =>
    isAnchor(end) ? end : { part: null, offset: pointOf(end) };
  const vectorOf = (point: Point): IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string> =>
    pointOf(point);
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeStrut, string> = {
    type: "strut",
    from: anchorOf(input.from),
    to: anchorOf(input.to),
    section: {
      width: input.width,
      depth: input.thickness,
      ...(input.across === undefined ? {} : { across: vectorOf(input.across) }),
    },
  };
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      accepts: "both",
    },
    from: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      project: { type: "along", fraction: 0 },
      accepts: "support",
    },
    to: {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      project: { type: "along", fraction: 1 },
      accepts: "support",
    },
  };
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
  });
}

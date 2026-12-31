import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeCord } from "../../../primitives/media/AutoMovieArchetypeCord";
import { cordPointOf } from "./cordPointOf";

type End = AutoMovieArchetypeCord.IBaseInput["points"][number];
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;
type BoundPoint = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

function isAnchor(end: End): end is Anchor {
  return "part" in end;
}

function endPort(point: BoundPoint): IAutoMoviePartLeaf.IPort {
  return {
    frame: { type: "turns", xyz: [point.x, point.y, point.z], turns: [] },
    accepts: "both",
  };
}

/** Shape points and start and end ports of one cord, keeping anchors for the engine. */
export function cordPoints(points: readonly End[]): {
  readonly points: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelPoint, string>[];
  readonly ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>>;
} {
  const shapePoints = points.map((point): IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelPoint,
    string
  > => isAnchor(point) ? point : cordPointOf(point));
  const ports: Record<string, IAutoMoviePartLeaf.IPort> = {};
  const first = points[0];
  const last = points[points.length - 1];
  const start = first === undefined ? null : cordPointOf(first);
  const end = last === undefined ? null : cordPointOf(last);
  if (start !== null) ports.start = endPort(start);
  if (end !== null) ports.end = endPort(end);
  return { points: shapePoints, ports };
}

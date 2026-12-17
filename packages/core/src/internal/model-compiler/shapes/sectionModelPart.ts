import type {
  IAutoMovieModelAnchor,
  IAutoMovieProfilePoint,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareVertices } from "../../convex-hull/planarHull/prepareVertices";
import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { prepareLocalDirection } from "../../rigid-transforms/rigidTransform/prepareLocalDirection";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { prepareRelative } from "../../rigid-transforms/rigidTransform/prepareRelative";
import type { IModelContext } from "../IModelContext";
import { placeModelAnchor } from "../placeModelAnchor";
import { readModelPart, type IModelPartReading } from "../readModelPart";

/**
 * The cut of a convex part by a plane. Its points have the plane's Z as their
 * first coordinate and its X as their second, so they run counterclockwise about
 * the plane's `+Y`.
 */
export interface IModelPartSection {
  /** The plane's frame in the model. */
  readonly frame: IAutoMovieRigidTransform;

  /** The cut's corners, counterclockwise. */
  readonly outline: readonly IAutoMovieProfilePoint[];

  /** A point of the model brought square into the plane. */
  readonly point: (point: IAutoMovieVector3) => IAutoMovieProfilePoint;

  /** A direction of the model brought square into the plane. */
  readonly direction: (direction: IAutoMovieVector3) => IAutoMovieProfilePoint;
}

/**
 * Cut a convex part by the plane square to an anchor's `+Y`.
 *
 * Every edge of the hull with one corner on each side gives a point, and a corner
 * within `tol.merge` of the plane gives itself, as `mesh_plane` of trimesh
 * `b185452cfb` (`trimesh/intersections.py`) sorts them.
 *
 * @throws {Error} If the part is no single convex cell or the plane misses it.
 */
export function sectionModelPart(
  context: IModelContext,
  name: string,
  plane: IAutoMovieModelAnchor,
): IModelPartSection {
  const part: IModelPartReading = readModelPart(context, name);
  const [only] = part.solids;
  if (only === undefined || part.solids.length !== 1 || only[0].cell === null)
    throw new Error(`"${name}" is no single convex cell to go round`);
  const frame: IAutoMovieRigidTransform = placeModelAnchor(context, plane);
  const read: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    prepareRelative(frame);
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint(
    read(
      prepareCompose(part.member.frame!)(prepareCompose(part.frame)(only[1])),
    ),
  );
  const cut: IAutoMovieProfilePoint[] = [];
  const edges = only[0].cell.hull.edges ?? [];
  const seen: Set<IAutoMovieVector3> = new Set();
  for (const edge of edges) {
    const [a, b] = edge.map(place) as [IAutoMovieVector3, IAutoMovieVector3];
    [a, b].forEach((point: IAutoMovieVector3, end: number): void => {
      if (Math.abs(point.y) > MERGE || seen.has(edge[end]!)) return;
      seen.add(edge[end]!);
      cut.push({ x: point.z, y: point.x });
    });
    if ((a.y > MERGE && b.y < -MERGE) || (a.y < -MERGE && b.y > MERGE)) {
      const share: number = a.y / (a.y - b.y);
      cut.push({
        x: a.z + (b.z - a.z) * share,
        y: a.x + (b.x - a.x) * share,
      });
    }
  }
  const outline: IAutoMovieProfilePoint[] = prepareVertices("x", "y")(cut);
  if (outline.length < 3) throw new Error(`its plane does not cut "${name}"`);
  const turn: (direction: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareLocalDirection(frame);
  return {
    frame,
    outline,
    point: (point: IAutoMovieVector3): IAutoMovieProfilePoint => {
      const local: IAutoMovieVector3 = turn({
        x: point.x - frame.position.x,
        y: point.y - frame.position.y,
        z: point.z - frame.position.z,
      });
      return { x: local.z, y: local.x };
    },
    direction: (direction: IAutoMovieVector3): IAutoMovieProfilePoint => {
      const local: IAutoMovieVector3 = turn(direction);
      return { x: local.z, y: local.x };
    },
  };
}

/** A point of a section's plane, in the plane's frame. */
export function liftModelSectionPoint({
  x,
  y,
}: IAutoMovieProfilePoint): IAutoMovieVector3 {
  return { x: y, y: 0, z: x };
}

/** `tol.merge` of trimesh's `constants.py`, metres. */
const MERGE: number = 1e-8;

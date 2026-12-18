import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../../convex-hull/hullQueries/prepareConvexHull2D";
import { preparePointHullDistance } from "../../convex-hull/hullQueries/preparePointHullDistance";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { UP } from "../../vectors/vector3/UP";
import type { IModelSolid } from "../IModelSolid";
import { cornerModelSolid } from "./cornerModelSolid";

/**
 * The distance from a site's origin to the part of its XZ plane that a solid
 * covers.
 *
 * A round bar covers an ellipse between the lines its ends cut, as
 * `FIQuery<Plane3, Cylinder3>` of GeometricTools `a8bf19c871`
 * (`GTE/Mathematics/IntrPlane3Cylinder3.h`) trims it. A solid with corners
 * covers the polygon its edges cross, as `mesh_plane` of trimesh `b185452`
 * (`trimesh/intersections.py`) does; a cone is read by its drawn corners.
 *
 * @param frame The solid's frame in the site's.
 * @returns Metres, 0 when it covers the origin, `null` when it misses the plane.
 */
export function clearModelSolid(
  solid: IModelSolid,
  frame: IAutoMovieRigidTransform,
): number | null {
  if (solid.cell === null) {
    const shape: IAutoMoviePrimitiveShape = (
      solid.geometry as { shape: IAutoMoviePrimitiveShape }
    ).shape;
    if (shape.type === "sphere") return clearBall(frame.position, shape.radius);
    if (shape.type === "cylinder" || shape.type === "capsule") {
      const axis: IAutoMovieVector3 = rotateVector(frame.rotation, UP);
      const reaches: (number | null)[] = [
        clearBar(frame.position, axis, shape.radius, shape.height / 2),
      ];
      if (shape.type === "capsule")
        for (const end of [-shape.height / 2, shape.height / 2])
          reaches.push(
            clearBall(
              {
                x: frame.position.x + end * axis.x,
                y: frame.position.y + end * axis.y,
                z: frame.position.z + end * axis.z,
              },
              shape.radius,
            ),
          );
      const found: number[] = reaches.filter((reach) => reach !== null);
      return found.length === 0 ? null : Math.min(...found);
    }
  }
  return clearCorners(cornerModelSolid(solid).map(preparePoint(frame)));
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function clearBall(centre: IAutoMovieVector3, radius: number): number | null {
  if (!(Math.abs(centre.y) < radius)) return null;
  const across: number = Math.sqrt(radius * radius - centre.y * centre.y);
  return Math.max(0, Math.hypot(centre.x, centre.z) - across);
}

function clearCorners(points: readonly IAutoMovieVector3[]): number | null {
  const cut: IAutoMovieVector3[] = [];
  const above: IAutoMovieVector3[] = [];
  const below: IAutoMovieVector3[] = [];
  for (const point of points)
    (point.y > 0 ? above : point.y < 0 ? below : cut).push(point);
  if (above.length === 0 || below.length === 0) return null;
  // Every line between two corners stays in the solid, its edges among them.
  for (const a of above)
    for (const b of below) {
      const share: number = a.y / (a.y - b.y);
      cut.push({
        x: a.x + share * (b.x - a.x),
        y: 0,
        z: a.z + share * (b.z - a.z),
      });
    }
  return preparePointHullDistance(prepareConvexHull2D()(cut))(ORIGIN);
}

/**
 * The distance to the ellipse a bar covers, between its ends.
 *
 * Read in the plane's own axes from the bar's centre: `u` along the bar's axis
 * and `v` across it. The nearest point follows `SqrDistanceSpecial` and
 * `Bisector` of GeometricTools `a8bf19c871`
 * (`GTE/Mathematics/DistPointHyperellipsoid.h`), multiplied through by the
 * longer half axis, so that a bar along the plane needs no ellipse.
 */
function clearBar(
  centre: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  radius: number,
  half: number,
): number | null {
  const level: number = Math.hypot(axis.x, axis.z);
  const ux: number = level === 0 ? 1 : axis.x / level;
  const uz: number = level === 0 ? 0 : axis.z / level;
  const u: number = -(centre.x * ux + centre.z * uz);
  const v: number = Math.abs(centre.x * uz - centre.z * ux);
  const drop: number = centre.y * level;
  /** Distance from the bar's axis, in the upright plane through it. */
  const off: number = u * axis.y + drop;
  const steep: number = axis.y * axis.y;
  let nearU: number = u;
  let nearV: number = v;
  if (v * v + off * off > radius * radius) {
    const far: number = Math.abs(off) / radius / steep;
    if (!(far < Infinity)) {
      if (!(Math.abs(off) < radius)) return null;
      nearV = Math.min(v, Math.sqrt(radius * radius - off * off));
    } else {
      let low: number = 0;
      let high: number = Math.hypot(v / radius, far) - 1;
      let step: number = (low + high) / 2;
      while (step > low && step < high) {
        const g: number =
          Math.hypot(v / (1 + step), off / (1 + step * steep)) - radius;
        if (g > 0) low = step;
        else if (g < 0) high = step;
        else break;
        step = (low + high) / 2;
      }
      nearU = (u - step * axis.y * drop) / (1 + step * steep);
      nearV = v / (1 + step);
    }
  }
  const middle: number = centre.y * axis.y;
  if (level === 0 && Math.abs(middle) > half) return null;
  if (level === 0) return Math.hypot(nearU - u, nearV - v);
  const end: number = Math.min(
    Math.max(nearU, (middle - half) / level),
    (middle + half) / level,
  );
  if (end === nearU) return Math.hypot(nearU - u, nearV - v);
  const chord: number = radius * radius - (end * axis.y + drop) ** 2;
  return chord < 0
    ? null
    : Math.hypot(end - u, Math.max(0, v - Math.sqrt(chord)));
}

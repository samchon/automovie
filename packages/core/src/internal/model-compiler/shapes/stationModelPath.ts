import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieModelShapePath,
  IAutoMovieProfilePoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { quaternionFromBasis } from "../../rotation/rotationOperations/quaternionFromBasis";
import type { IModelArcReading } from "./IModelArcReading";
import { readModelArc } from "./readModelArc";

/**
 * The frame at an angle of one of a path's elliptic arcs: `+X` along the arc as
 * it runs and `+Y` out of the ellipse.
 *
 * The point lies on the ellipse through the arc's corners, so a corner's angle
 * gives that corner. The point and its tangent are those of `ElCLib::EllipseD1`
 * of OCCT `e9852726ce` (`TKMath/ElCLib/ElCLib.cxx`), which `location_at` of
 * build123d `fce780c8c0` (`src/build123d/topology/one_d.py`) frames. As there,
 * an angle beyond the arc stays on its ellipse.
 *
 * @param station The arc's number among the path's arcs, from 0, and its angle in
 *   degrees, read as the arc's own `from` and `to`.
 * @throws {Error} If the path has no such arc or the angle is not finite.
 */
export function stationModelPath(
  shape: Pick<IAutoMovieModelShapePath, "points">,
  station: { readonly arc: number; readonly angle: number },
): IAutoMovieRigidTransform {
  const arcs: IAutoMovieModelEllipticArc[] = shape.points.filter(
    (point): point is IAutoMovieModelEllipticArc => "center" in point,
  );
  const arc: IAutoMovieModelEllipticArc | undefined = arcs[station.arc];
  if (arc === undefined)
    throw new Error(
      `a station on arc ${station.arc} needs one of the path's ${arcs.length} arcs`,
    );
  if (!Number.isFinite(station.angle))
    throw new Error(`a station's angle of ${station.angle} is not finite`);
  const { radii, step }: IModelArcReading = readModelArc(arc);
  const cosine: number = Math.cos(station.angle * DEG2RAD);
  const sine: number = Math.sin(station.angle * DEG2RAD);
  const along: IAutoMovieProfilePoint = {
    x: -radii.x * sine,
    y: radii.y * cosine,
  };
  const speed: number = Math.hypot(along.x, along.y);
  const x: number = along.x / speed;
  const y: number = along.y / speed;
  const turn: 1 | -1 = step > 0 ? 1 : -1;
  return {
    position: {
      x: arc.center.x + radii.x * cosine,
      y: arc.center.y + radii.y * sine,
      z: 0,
    },
    rotation: quaternionFromBasis(
      { x: turn * x, y: turn * y, z: 0 },
      { x: y, y: -x, z: 0 },
      { x: 0, y: 0, z: -turn },
    ),
  };
}

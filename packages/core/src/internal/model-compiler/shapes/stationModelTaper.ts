import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeBar,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { quaternionFromBasis } from "../../rotation/rotationOperations/quaternionFromBasis";
import { cross } from "../../vectors/vector3/cross";
import { normalize } from "../../vectors/vector3/normalize";
import { curveModelTaper } from "./curveModelTaper";

/**
 * The frame at a share of a flat bar's centre line: `+X` along the line and `+Y`
 * along local X, or with an angle out of the side that direction meets.
 *
 * The line and its tangent are those `Geom_BezierCurve::EvalD1` of OCCT
 * `e9852726ce` gives. The side is the one `clip_aabb_line` of Parry `b3c3584`
 * (`src/query/clip/clip_aabb_line.rs`) gives a ray from within a box, and the
 * ray's own direction through a corner. The section is as wide as the bar is
 * there, where its drawn box is as wide as the bar midway along that box.
 *
 * @throws {Error} If the station lies off the bar or the angle is not finite.
 */
export function stationModelTaper(
  shape: IAutoMovieModelShapeBar,
  station: IAutoMovieModelAnchor.IStation,
): IAutoMovieRigidTransform {
  const { at, angle } = station;
  if (!(at >= 0 && at <= 1))
    throw new Error(`a station of ${at} lies off the bar, 0 to 1`);
  const { point, tangent } = curveModelTaper(shape, at);
  const along: IAutoMovieVector3 = normalize(tangent);
  const first: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const second: IAutoMovieVector3 = cross(along, first);
  if (angle === undefined)
    return {
      position: point,
      rotation: quaternionFromBasis(along, first, second),
    };
  if (!Number.isFinite(angle))
    throw new Error(`a station's angle of ${angle} is not finite`);
  const size: number = 1 - (1 - (shape.taper ?? 1)) * at;
  const cosine: number = Math.cos(angle * DEG2RAD);
  const sine: number = Math.sin(angle * DEG2RAD);
  const width: number = (shape.width * size) / 2 / Math.abs(cosine);
  const depth: number = (shape.depth * size) / 2 / Math.abs(sine);
  const reach: number = Math.min(width, depth);
  const blend = (a: number, b: number): IAutoMovieVector3 => ({
    x: first.x * a + second.x * b,
    y: first.y * a + second.y * b,
    z: first.z * a + second.z * b,
  });
  const out: IAutoMovieVector3 = blend(
    width <= depth ? Math.sign(cosine) * (width < depth ? 1 : Math.abs(cosine)) : 0,
    depth <= width ? Math.sign(sine) * (depth < width ? 1 : Math.abs(sine)) : 0,
  );
  const offset: IAutoMovieVector3 = blend(reach * cosine, reach * sine);
  return {
    position: {
      x: point.x + offset.x,
      y: point.y + offset.y,
      z: point.z + offset.z,
    },
    rotation: quaternionFromBasis(along, out, cross(along, out)),
  };
}

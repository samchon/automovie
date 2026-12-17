import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeNearest,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareShapeLocalQuery } from "../../physical-shape/query/prepareShapeLocalQuery";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelSolid } from "../IModelSolid";
import { MODEL_ORIGIN } from "../MODEL_ORIGIN";
import { readModelCollider } from "./readModelCollider";

/** A solid's nearest surface point, all in the solid's frame. */
export type IModelProjection = Pick<
  IAutoMoviePhysicalShapeNearest.IResult,
  "distance" | "point" | "normal"
>;

/**
 * The point of a solid's surface nearest a point, with the outward normal
 * there.
 *
 * A cylinder follows `project_local_point` of Parry `b3c3584ce9`
 * (`src/query/point/point_cylinder.rs`) without its `solid` flag, which takes a
 * point inside to the surface too. Other solids are read by Core's collider
 * query, a cone by its drawn corners.
 *
 * @returns `null` for a plane; the distance is negative inside, metres.
 */
export function projectModelSolid(
  solid: IModelSolid,
  point: IAutoMovieVector3,
): IModelProjection | null {
  if (solid.cell === null) {
    const shape: IAutoMoviePrimitiveShape = (
      solid.geometry as { shape: IAutoMoviePrimitiveShape }
    ).shape;
    if (shape.type === "cylinder")
      return projectBar(point, shape.radius, shape.height / 2);
  }
  const collider = readModelCollider(solid.geometry, solid.cell, new Map());
  if (collider === null) return null;
  const base: IAutoMoviePhysicalShape.IBase = {
    id: "",
    material: "",
    transform: MODEL_ORIGIN,
  };
  return prepareShapeLocalQuery(
    collider.kind === "hull"
      ? { ...base, ...collider, points: [...collider.points] }
      : { ...base, ...collider },
  )({ centre: MODEL_ORIGIN.position, rotation: MODEL_ORIGIN.rotation }).nearest(
    point,
    point,
  );
}

function projectBar(
  point: IAutoMovieVector3,
  radius: number,
  half: number,
): IModelProjection {
  const across: number = Math.hypot(point.x, point.z);
  const out: IAutoMovieVector3 =
    across === 0
      ? { x: 1, y: 0, z: 0 }
      : { x: point.x / across, y: 0, z: point.z / across };
  const top: boolean = point.y >= 0;
  const cap: IAutoMovieVector3 = { x: 0, y: top ? 1 : -1, z: 0 };
  const toEnd: number = half - Math.abs(point.y);
  const toSide: number = radius - across;
  if (toEnd >= 0 && toSide >= 0)
    return toEnd < toSide
      ? {
          distance: -toEnd,
          point: { ...point, y: top ? half : -half },
          normal: cap,
        }
      : {
          distance: -toSide,
          point: { x: out.x * radius, y: point.y, z: out.z * radius },
          normal: out,
        };
  const reach: number = Math.min(across, radius);
  const near: IAutoMovieVector3 = {
    x: out.x * reach,
    y: Math.min(Math.max(point.y, -half), half),
    z: out.z * reach,
  };
  return {
    distance: Math.hypot(Math.max(0, -toEnd), Math.max(0, -toSide)),
    point: near,
    normal:
      toSide >= 0 ? cap : toEnd >= 0 ? out : normalize(subtract(point, near)),
  };
}

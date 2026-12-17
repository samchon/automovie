import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";
import { quadraticRoots } from "../../polynomial-roots/quadraticRoots";
import { radialPrimitiveCorners } from "../../primitive-tessellation/radialPrimitiveCorners";
import { addScaled } from "../../vectors/vector3/addScaled";
import { dot } from "../../vectors/vector3/dot";
import { scale } from "../../vectors/vector3/scale";
import type { IModelSolid } from "../IModelSolid";

/** Where a line crosses a solid's surface. */
export interface IModelCrossing {
  /** Metres along the line from its point, negative behind it. */
  readonly along: number;

  /** Outward unit normal of the surface crossed, in the solid's frame. */
  readonly normal: IAutoMovieVector3;
}

/** The part of a line that lies in a solid. */
export interface IModelClip {
  readonly enter: IModelCrossing;
  readonly exit: IModelCrossing;
}

type IPlane = Pick<IAutoMoviePhysicalHullFaces.IFace, "normal" | "offset">;

/**
 * The part of a straight line that lies in a solid, or `null` when it misses.
 *
 * Solids with flat faces follow `ConvexHullShape::CastRayHelper` of Jolt
 * `7f019b736a` (`Jolt/Physics/Collision/Shape/ConvexHullShape.cpp`); a cone is
 * read by its drawn corners. Balls follow its `RaySphere` with both fractions
 * (`Jolt/Geometry/RaySphere.h`), and a capsule joins its cylinder and end balls
 * as `RayCapsule` (`Jolt/Geometry/RayCapsule.h`). A cylinder follows
 * `FIQuery<Line3, Cylinder3>` of GeometricTools `a8bf19c871`
 * (`GTE/Mathematics/IntrLine3Cylinder3.h`).
 *
 * The normal is that of the surface that bounds the line, as
 * `cast_local_ray_and_get_normal` of Parry `b3c3584ce9` (`src/query/ray`)
 * returns it: on an edge it is never that of a face the line runs along, such as
 * the one two cells share.
 *
 * @param origin A point of the line in the solid's frame.
 * @param direction Its unit direction there.
 */
export function clipModelSolid(
  solid: IModelSolid,
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): IModelClip | null {
  if (solid.cell !== null)
    return clipPlanes(solid.cell.hull.faces, origin, direction);
  const shape: IAutoMoviePrimitiveShape = (
    solid.geometry as { shape: IAutoMoviePrimitiveShape }
  ).shape;
  switch (shape.type) {
    case "box":
      return clipPlanes(
        [
          ...slab("x", shape.width / 2),
          ...slab("y", shape.height / 2),
          ...slab("z", shape.depth / 2),
        ],
        origin,
        direction,
      );
    case "sphere":
      return clipBall(origin, direction, shape.radius);
    case "cylinder":
      return clipBar(origin, direction, shape.radius, shape.height / 2);
    case "capsule": {
      const half: number = shape.height / 2;
      return [-half, half]
        .map((y: number): IModelClip | null =>
          clipBall({ ...origin, y: origin.y - y }, direction, shape.radius),
        )
        .reduce(join, clipBar(origin, direction, shape.radius, half));
    }
    case "cone":
      return clipPlanes(
        buildPhysicalHullFaces(radialPrimitiveCorners(shape)).faces,
        origin,
        direction,
      );
    case "plane":
      return null;
  }
}

function slab(axis: "x" | "y" | "z", half: number): IPlane[] {
  return [-1, 1].map(
    (sign: number): IPlane => ({
      normal: { x: 0, y: 0, z: 0, [axis]: sign },
      offset: half,
    }),
  );
}

function clipPlanes(
  planes: readonly IPlane[],
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): IModelClip | null {
  let enter: IModelCrossing = { along: -Infinity, normal: direction };
  let exit: IModelCrossing = { along: Infinity, normal: direction };
  for (const { normal, offset } of planes) {
    const gap: number = dot(origin, normal) - offset;
    const pace: number = dot(direction, normal);
    if (Math.abs(pace) < PARALLEL) {
      if (gap > 0) return null;
      continue;
    }
    const along: number = -gap / pace;
    if (pace < 0) {
      if (along > enter.along) enter = { along, normal };
    } else if (along < exit.along) exit = { along, normal };
  }
  return enter.along <= exit.along ? { enter, exit } : null;
}

/** The slope below which Jolt's `CastRayHelper` takes a line as parallel. */
const PARALLEL: number = 1e-12;

function clipBall(
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  radius: number,
): IModelClip | null {
  return between(
    quadraticRoots(
      dot(direction, direction),
      2 * dot(origin, direction),
      dot(origin, origin) - radius * radius,
    ),
    (along: number): IAutoMovieVector3 =>
      scale(addScaled(origin, direction, along), 1 / radius),
  );
}

/** A line and a bar about `Y`: the round wall between the two end planes. */
function clipBar(
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  radius: number,
  half: number,
): IModelClip | null {
  const ends: IModelClip | null = clipPlanes(
    slab("y", half),
    origin,
    direction,
  );
  const a: number = direction.x * direction.x + direction.z * direction.z;
  const c: number =
    origin.x * origin.x + origin.z * origin.z - radius * radius;
  if (a === 0) return c <= 0 ? ends : null;
  const wall: IModelClip | null = between(
    quadraticRoots(a, 2 * (origin.x * direction.x + origin.z * direction.z), c),
    (along: number): IAutoMovieVector3 => ({
      x: (origin.x + along * direction.x) / radius,
      y: 0,
      z: (origin.z + along * direction.z) / radius,
    }),
  );
  if (wall === null || ends === null) return null;
  const enter: IModelCrossing =
    wall.enter.along > ends.enter.along ? wall.enter : ends.enter;
  const exit: IModelCrossing =
    wall.exit.along < ends.exit.along ? wall.exit : ends.exit;
  return enter.along <= exit.along ? { enter, exit } : null;
}

function between(
  roots: readonly number[],
  normal: (along: number) => IAutoMovieVector3,
): IModelClip | null {
  if (roots.length === 0) return null;
  const [enter, exit]: IModelCrossing[] = [
    Math.min(...roots),
    Math.max(...roots),
  ].map((along: number): IModelCrossing => ({ along, normal: normal(along) }));
  return { enter: enter!, exit: exit! };
}

/** The clip of two solids that form one convex solid together. */
function join(a: IModelClip | null, b: IModelClip | null): IModelClip | null {
  if (a === null || b === null) return a ?? b;
  return {
    enter: b.enter.along < a.enter.along ? b.enter : a.enter,
    exit: b.exit.along > a.exit.along ? b.exit : a.exit,
  };
}

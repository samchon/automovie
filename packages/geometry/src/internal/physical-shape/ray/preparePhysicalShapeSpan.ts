import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigSolidCylinder,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";
import { ZERO } from "../../vectors/vector3/ZERO";
import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
import { normalize } from "../../vectors/vector3/normalize";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import { spanCapsule } from "./spanCapsule";
import { spanCylinder } from "./spanCylinder";
import { spanPlanes } from "./spanPlanes";
import { spanSphere } from "./spanSphere";

/** Prepare the part of any line that lies inside a convex solid, in the solid's own axes. */
export function preparePhysicalShapeSpan(
  shape: IAutoMoviePhysicalShape | IAutoMovieRigSolidCylinder,
): (
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
) => IPhysicalShapeRaySpan | undefined {
  if (shape.kind === "sphere") {
    const { radius } = shape;
    return (from, along) => spanSphere(from, along, ZERO, radius);
  }
  if (shape.kind === "capsule") {
    const { radius, halfLength } = shape;
    return (from, along) => spanCapsule(from, along, radius, halfLength);
  }
  if (shape.kind === "cylinder") {
    const { radius, halfLength } = shape;
    return (from, along) => spanCylinder(
      from,
      along,
      { x: 0, y: 1, z: 0 },
      radius,
      halfLength,
    );
  }
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    const planes = [
      { normal: { x: 1, y: 0, z: 0 }, offset: x },
      { normal: { x: -1, y: 0, z: 0 }, offset: x },
      { normal: { x: 0, y: 1, z: 0 }, offset: y },
      { normal: { x: 0, y: -1, z: 0 }, offset: y },
      { normal: { x: 0, y: 0, z: 1 }, offset: z },
      { normal: { x: 0, y: 0, z: -1 }, offset: z },
    ];
    return (from, along) => spanPlanes(from, along, planes);
  }
  if (shape.affineCapsule) {
    const { a: start, b, radii: axes } = shape.affineCapsule;
    const a = { ...start };
    const radii = { ...axes };
    const unscale = (p: IAutoMovieVector3): IAutoMovieVector3 =>
      ({ x: p.x / radii.x, y: p.y / radii.y, z: p.z / radii.z });
    const axis = unscale(subtract(b, a));
    const h = length(axis) / 2;
    const y = h ? normalize(axis) : { x: 0, y: 1, z: 0 };
    const x = normalize(cross(y, Math.abs(y.z) < Math.abs(y.y)
      ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 }));
    const z = cross(x, y);
    const own = (p: IAutoMovieVector3): IAutoMovieVector3 =>
      ({ x: dot(x, p), y: dot(y, p), z: dot(z, p) });
    return (from, along) => {
      const direction = own(unscale(along));
      const speed = length(direction);
      const origin = own(unscale(subtract(from, a)));
      origin.y -= h;
      const unit = scale(direction, 1 / speed);
      const span = h ? spanCapsule(origin, unit, 1, h) : spanSphere(origin, unit, ZERO, 1);
      if (!span) return undefined;
      // Normals follow the inverse transpose, distances the inverse speed.
      const n = span.normal;
      return {
        enter: span.enter / speed,
        leave: span.leave / speed,
        normal: normalize(unscale({
          x: n.x * x.x + n.y * y.x + n.z * z.x,
          y: n.x * x.y + n.y * y.y + n.z * z.y,
          z: n.x * x.z + n.y * y.z + n.z * z.z,
        })),
      };
    };
  }
  const { faces } = readPhysicalShapeHull(shape);
  return (from, along) => spanPlanes(from, along, faces);
}

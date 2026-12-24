import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigSolidCylinder,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";
import { ZERO } from "../../vectors/vector3/ZERO";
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
  const { faces } = readPhysicalShapeHull(shape);
  return (from, along) => spanPlanes(from, along, faces);
}

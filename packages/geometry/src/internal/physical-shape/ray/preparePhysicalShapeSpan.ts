import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigSolidCylinder,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../../convex-hull/physical-hull/buildPhysicalHullFaces";
import { ZERO } from "../../vectors/vector3/ZERO";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import { prepareAffineSpan } from "./prepareAffineSpan";
import { spanCapsule } from "./spanCapsule";
import { spanEndpointCylinder } from "./spanEndpointCylinder";
import { spanPlanes } from "./spanPlanes";
import { spanSphere } from "./spanSphere";

/** Prepare the part of any line that lies inside a convex solid, in the solid's own axes. */
export function preparePhysicalShapeSpan(
  shape: IAutoMoviePhysicalShape | IAutoMovieRigSolidCylinder,
  requireVolume: boolean = false,
): (
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  reach?: number,
  refine?: boolean,
  line?: readonly bigint[],
) => IPhysicalShapeRaySpan | undefined {
  if (shape.kind === "sphere") {
    const { radius } = shape;
    if (requireVolume && radius <= 0) throw new RangeError("it encloses no volume");
    return (from, along, reach, refine, line) => spanSphere(from, along, ZERO, radius, reach, refine, line);
  }
  if (shape.kind === "capsule") {
    const { radius, halfLength } = shape;
    if (requireVolume && (radius <= 0 || halfLength < 0))
      throw new RangeError("it encloses no volume");
    return (from, along, reach, refine, line) => spanCapsule(from, along, radius, halfLength, reach, refine, line);
  }
  if (shape.kind === "cylinder") {
    const { radius, halfLength } = shape;
    if (requireVolume && (radius <= 0 || halfLength <= 0))
      throw new RangeError("it encloses no volume");
    const a = { x: 0, y: -halfLength, z: 0 };
    const b = { x: 0, y: halfLength, z: 0 };
    const axis = { x: 0, y: 1, z: 0 };
    return (from, along, reach = Infinity) => spanEndpointCylinder(
      from, along, a, b, axis, radius, reach,
    );
  }
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    if (requireVolume && (x <= 0 || y <= 0 || z <= 0))
      throw new RangeError("it encloses no volume");
    const planes = [
      { normal: { x: 1, y: 0, z: 0 }, offset: x },
      { normal: { x: -1, y: 0, z: 0 }, offset: x },
      { normal: { x: 0, y: 1, z: 0 }, offset: y },
      { normal: { x: 0, y: -1, z: 0 }, offset: y },
      { normal: { x: 0, y: 0, z: 1 }, offset: z },
      { normal: { x: 0, y: 0, z: -1 }, offset: z },
    ];
    return (from, along, reach, refine, line) => spanPlanes(from, along, planes, reach, refine, line);
  }
  const affine = shape.affineCapsule;
  if (affine) {
    const { x, y, z } = affine.radii;
    if (x <= 0 || y <= 0 || z <= 0) throw new RangeError("it encloses no volume");
    return prepareAffineSpan(affine.a, affine.b, { x, y, z });
  }
  // A supplied hull can be edited after preparation. Retain only its planes.
  const { faces } = shape.hull ?? buildPhysicalHullFaces(shape.points, false);
  if (requireVolume && faces.length === 0) throw new RangeError("it encloses no volume");
  const planes = faces.map(({ normal, offset }) => ({
    normal: { x: normal.x, y: normal.y, z: normal.z },
    offset,
  }));
  return (from, along, reach, refine, line) => spanPlanes(from, along, planes, reach, refine, line);
}

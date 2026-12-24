import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { addScaled } from "../../vectors/vector3/addScaled";
import { distance } from "../../vectors/vector3/distance";
import { normalize } from "../../vectors/vector3/normalize";
import { subtract } from "../../vectors/vector3/subtract";
import { readRaySpan } from "./readRaySpan";
import { spanCylinder } from "./spanCylinder";

/** Prepare exact ray casts against a cylinder with flat ends. */
export function prepareCylinderCast({
  from: start,
  to: end,
  radius,
}: AutoMovieGeometryPhysicalShapeRay.ICylinder): AutoMovieGeometryPhysicalShapeRay.Cast {
  const axis: IAutoMovieVector3 = normalize(subtract(end, start));
  const halfLength: number = distance(start, end) / 2;
  const centre: IAutoMovieVector3 = addScaled(start, axis, halfLength);
  return (from, direction, reach) => {
    const along: IAutoMovieVector3 = normalize(direction);
    return readRaySpan(
      spanCylinder(subtract(from, centre), along, axis, radius, halfLength),
      from,
      along,
      reach,
    );
  };
}

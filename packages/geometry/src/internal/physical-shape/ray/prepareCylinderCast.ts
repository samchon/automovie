import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicalShapeRay } from "../../../physics/collision/AutoMovieGeometryPhysicalShapeRay";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { length } from "../../vectors/vector3/length";
import { normalizationScale } from "../../vectors/vector3/normalizationScale";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import { prepareCylinderSpan } from "./prepareCylinderSpan";
import { readRaySpan } from "./readRaySpan";

/** Prepare exact ray casts against a cylinder with flat ends. */
export function prepareCylinderCast({
  from: start,
  to: end,
  radius,
}: AutoMovieGeometryPhysicalShapeRay.ICylinder): AutoMovieGeometryPhysicalShapeRay.Cast {
  const a = { x: start.x, y: start.y, z: start.z };
  const b = { x: end.x, y: end.y, z: end.z };
  let delta: IAutoMovieVector3 = subtract(b, a);
  // Opposite endpoints can overflow the full displacement even when half fits.
  const half: boolean = overflowsBinary64(delta.x) ||
    overflowsBinary64(delta.y) || overflowsBinary64(delta.z);
  if (half) delta = subtract(scale(b, 0.5), scale(a, 0.5));
  const divisor: number = normalizationScale(delta);
  const scaled: IAutoMovieVector3 = divisor === 0 ? delta : {
    x: delta.x / divisor,
    y: delta.y / divisor,
    z: delta.z / divisor,
  };
  const magnitude: number = length(scaled);
  if (magnitude === 0) throw new RangeError("Cylinder endpoints must be distinct.");
  const axis: IAutoMovieVector3 = scale(scaled, 1 / magnitude);
  const span: ReturnType<typeof prepareCylinderSpan> = prepareCylinderSpan(a, b, axis, radius);
  return (from, direction, reach) => {
    const along: IAutoMovieVector3 = { x: direction.x, y: direction.y, z: direction.z };
    const origin: IAutoMovieVector3 = { x: from.x, y: from.y, z: from.z };
    return readRaySpan(span(origin, along), origin, along, reach);
  };
}

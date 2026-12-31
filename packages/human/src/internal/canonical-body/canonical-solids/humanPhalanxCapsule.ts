import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieVector3,
} from "@automovie/interface";

// The proximal ball is centred on the carrier pivot. At a fingertip the
// outer cap reaches the measured end, while joint balls meet centre to centre.
export function humanPhalanxCapsule(
  from: IAutoMovieVector3,
  end: IAutoMovieVector3,
  radius: number,
  tip: boolean,
): IAutoMoviePhysicalShapeCapsule {
  const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(end, from);
  const span: number = AutoMovieGeometryVector3.length(axis);
  // Detects arithmetic overflow in the distance between the joint centres.
  if (span === 0 || span === Infinity || radius <= 0)
    throw new RangeError("A phalanx needs distinct centres and a positive measured radius.");
  const length: number = tip ? span - Math.min(radius, span) : span;
  const halfLength: number = length / 2;
  if (length > 0 && halfLength === 0)
    throw new RangeError("Unrepresentable phalanx half-length.");
  return {
    id: "body",
    material: "skin",
    kind: "capsule",
    radius,
    halfLength,
    transform: {
      position: AutoMovieGeometryVector3.scale(axis, halfLength / span),
      rotation: AutoMovieGeometryMath.rotationBetween(
        { x: 0, y: 1, z: 0 },
        axis,
      ),
    },
  };
}

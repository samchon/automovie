import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanPosture } from "../../body-anatomy/posture/IHumanPosture";
import type { IHumanHandFrame } from "../../hand/IHumanHandFrame";

/**
 * The directions of the left arm in its drawn posture, forward, up and outward: that of the upper arm,
 * and the frame of the hand, which a straight wrist holds in line with the forearm.
 *
 * The elbow bends in the plane of the upper arm and forward. The side of the thumb is square to the
 * forearm in that plane, forward in a straight arm and up in a square elbow, and the palm faces the
 * trunk.
 */
export function humanArmPostureOf(
  { shoulderAbduction, elbowFlexion }: Pick<IHumanPosture, "shoulderAbduction" | "elbowFlexion">,
): { readonly upper: AutoMovieVector3Tuple; readonly hand: IHumanHandFrame } {
  const raised: number = shoulderAbduction * Math.PI / 180;
  const bent: number = elbowFlexion * Math.PI / 180;
  const upper: AutoMovieVector3Tuple = [
    0,
    -AutoMovieGeometryMath.cos(raised),
    AutoMovieGeometryMath.sin(raised),
  ];
  const [cos, sin]: [number, number] = [
    AutoMovieGeometryMath.cos(bent),
    AutoMovieGeometryMath.sin(bent),
  ];
  const along: AutoMovieVector3Tuple = [sin, cos * upper[1], cos * upper[2]];
  const across: AutoMovieVector3Tuple = [cos, -sin * upper[1], -sin * upper[2]];
  return {
    upper,
    hand: {
      along,
      across,
      palmar: AutoMovieGeometrySolidVector.cross(across, along),
    },
  };
}

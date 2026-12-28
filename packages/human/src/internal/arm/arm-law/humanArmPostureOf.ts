import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanPosture } from "../../body-anatomy/posture/IHumanPosture";
import type { IHumanHandFrame } from "../../hand/IHumanHandFrame";

const TRIG: Float64Array = new Float64Array(4);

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
  AutoMovieGeometryBinary64Operations.writeSineCosine(raised, TRIG, 0);
  AutoMovieGeometryBinary64Operations.writeSineCosine(bent, TRIG, 2);
  const sinRaised: number = TRIG[0]!;
  const cosRaised: number = TRIG[1]!;
  const sin: number = TRIG[2]!;
  const cos: number = TRIG[3]!;
  const upper: AutoMovieVector3Tuple = [0, -cosRaised, sinRaised];
  const along: AutoMovieVector3Tuple = [sin, cos * upper[1], cos * upper[2]];
  const across: AutoMovieVector3Tuple = [cos, -sin * upper[1], -sin * upper[2]];
  return {
    upper,
    hand: {
      along,
      across,
      // Algebraically identical to cross(across, along) because sin^2 + cos^2 = 1.
      palmar: [0, -sinRaised, -cosRaised],
    },
  };
}

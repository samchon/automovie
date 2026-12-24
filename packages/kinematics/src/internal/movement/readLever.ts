import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { readAmplitude } from "../pendulum/readAmplitude";
import type { ILeverShape } from "./ILeverShape";

/**
 * Read a swinging beam's angle from the horizontal, degrees, at the seconds since it was let go.
 *
 * The sine of half the angle from the hanging position is `k sn(w t + K)`, which is `k cn(w t) / dn(w t)`.
 *
 * @reference NIST Digital Library of Mathematical Functions, release 1.2.9, https://dlmf.nist.gov/22.19#i,
 *   equation 22.19.2.
 */
export function readLever(
  { pace, share, amplitude }: ILeverShape,
  seconds: number,
): IAutoMovieMotionProfile.IState {
  const modulus: number = Math.sqrt((1 - share) * (1 + share));
  const phase: number = readAmplitude(amplitude, pace * seconds);
  const sine: number = Math.sin(phase);
  const delta: number = Math.sqrt(1 - (modulus * sine) ** 2);
  const hanging: number = 2 * Math.asin(modulus * Math.cos(phase) / delta);
  return {
    value: 90 - hanging / Q.DEG2RAD,
    rate: 2 * pace * modulus * share * sine / delta / Q.DEG2RAD,
    acceleration: pace ** 2 * Math.sin(hanging) / Q.DEG2RAD,
  };
}

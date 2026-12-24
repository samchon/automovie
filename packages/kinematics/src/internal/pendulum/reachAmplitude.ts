import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IAmplitude } from "./IAmplitude";
import { readAmplitude } from "./readAmplitude";

/** Find the argument at which Jacobi's amplitude reaches an angle, radians. The amplitude is odd and rises. */
export function reachAmplitude(amplitude: IAmplitude, angle: number): number {
  if (angle === 0) return 0;
  if (angle < 0) return -reachAmplitude(amplitude, -angle);
  let high: number = angle;
  while (readAmplitude(amplitude, high) < angle) high *= 2;
  return Math3.bracketedCrossing({
    f: (argument: number): number => readAmplitude(amplitude, argument) - angle,
    past: (value: number): boolean => value >= 0,
    low: 0,
    high,
    tolerance: 1e-12,
  }).high;
}

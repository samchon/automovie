import { AutoMovieGeometryGravity } from "@automovie/geometry";
const STANDARD_GRAVITY = AutoMovieGeometryGravity.STANDARD;

export function resolveCenterOfMassFrequency(
  length: number,
  gravity: number = STANDARD_GRAVITY,
): number {
  if (length <= 0 || gravity <= 0)
    throw new Error(
      `The inverted pendulum needs a positive length and gravity, got ${length} and ${gravity}`,
    );
  return Math.sqrt(gravity / length);
}

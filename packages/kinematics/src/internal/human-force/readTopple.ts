import { readAmplitude } from "../pendulum/readAmplitude";
import type { IPreparedTopple } from "./IPreparedTopple";

/** Read a falling pendulum's turn from the vertical at a second, radians, level from its end on. */
export function readTopple({ seconds, angle, pace, share, amplitude, passed }: IPreparedTopple): (second: number) => number {
  return (second: number): number => second >= seconds ? Math.PI / 2 : second <= 0 ? angle
    : 2 * Math.atan(share * Math.tan(readAmplitude(amplitude, pace * (second + passed))));
}

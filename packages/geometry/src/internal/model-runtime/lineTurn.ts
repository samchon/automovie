import {
  acosBinary64,
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import type { ILineDrive } from "./ILineDrive";

/** Angle in radians on the circle-sphere intersection branch through rest. */
export function lineTurn(drive: ILineDrive, at: number): number {
  if (at === 0) return 0;
  const { initial, transverse, along, across, rise } = drive;
  // Expanding squared distance leaves a cos(turn) + b sin(turn) equal
  // to the resting dot product plus the change in squared nock radius / 2.
  const a: number = initial + at * along;
  const b: number = transverse + at * across;
  const extent: number = hypotBinary64(a, b);
  const ratio: number = extent === 0 ? Infinity : (initial + at * (rise + at / 2)) / extent;
  if (Math.abs(ratio) > 1)
    throw new RangeError("A line cannot reach its moving endpoint");
  const angle: number = atan2Binary64(b, a) -
    Math.sign(transverse || b) * acosBinary64(ratio);
  return atan2Binary64(sinBinary64(angle), cosBinary64(angle));
}

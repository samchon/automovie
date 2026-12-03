import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkHeadingSeparated } from "./IWalkHeadingSeparated";

/*
 * A step turn's footprint (Hase and Stein 1999): the turning foot steps round
 * the standing foot's last footprint to its own side of it at the new facing,
 * the two feet their offsets apart across that facing, so a walk turning
 * about before it sets off pivots on the standing foot (an arrival's step
 * turns stay centred on the arrival point instead, `walkStepsFootprints`).
 * Parameter side: The stepping foot.
 * Parameter lateral: The footprint's own offset across the facing, metres.
 * Returns: The footprint's ankle, world metres, by the standing foot's last
 * footprint and its own offset across the facing; the footprint's facing,
 * degrees; and its ankle height, world metres.
 */
export function prepareWalkHeadingAround(
  side: AutoMovieHumanSide,
  lateral: number,
): (
  other: IWalkHeadingSeparated,
  toward: number,
  height: number,
) => IAutoMovieVector3 {
  const sign: number = side === "left" ? 1 : -1;
  const own: number = Math.abs(lateral);
  return (other, toward, height) => {
    const a: number = (toward * Math.PI) / 180;
    // The facing's +X, the body's left.
    const lx: number = Math.cos(a);
    const lz: number = -Math.sin(a);
    const gap: number = own + Math.abs(other.lateral);
    return {
      x: other.point.x + sign * gap * lx,
      y: height,
      z: other.point.z + sign * gap * lz,
    };
  };
}

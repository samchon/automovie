import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILimbReach } from "./ILimbReach";

/**
 * Tell how far a direction may surely turn, whichever way, before it meets the border of a limb.
 *
 * The border is laid out in pieces of at most a degree, so none of its points lies farther than
 * half a degree from the nearest end of a piece. The border has to run straight between whole
 * degrees of azimuth.
 *
 * @returns Degrees that are never more than the true distance. Near the border they fall below zero.
 */
export function prepareLimbClearance(
  { along, from, across, most }: Pick<ILimbReach, "along" | "from" | "across" | "most">,
): (direction: IAutoMovieVector3) => number {
  const ends: number[] = [];
  for (let azimuth: number = 0; azimuth < 360; ++azimuth) {
    const [low, high]: readonly [number, number] = [
      most(azimuth),
      most(azimuth + 1),
    ];
    const pieces: number = Math.ceil(1 + Math.abs(high - low));
    for (let piece: number = 0; piece < pieces; ++piece) {
      const share: number = piece / pieces;
      const turn: number = AutoMovieGeometryMath.radians(azimuth + share);
      const swing: number = AutoMovieGeometryMath.radians(low + share * (high - low));
      const outward: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        AutoMovieGeometryVector3.scale(from, AutoMovieGeometryMath.cos(turn)),
        across,
        AutoMovieGeometryMath.sin(turn),
      );
      const { x, y, z } = AutoMovieGeometryVector3.addScaled(
        AutoMovieGeometryVector3.scale(along, AutoMovieGeometryMath.cos(swing)),
        outward,
        AutoMovieGeometryMath.sin(swing),
      );
      ends.push(x, y, z);
    }
  }
  const table: Float64Array = Float64Array.from(ends);
  return ({ x, y, z }) => {
    let nearest: number = -1;
    for (let i: number = 0; i < table.length; i += 3)
      nearest =
        Math.max(nearest, x * table[i]! + y * table[i + 1]! + z * table[i + 2]!);
    return AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(Math.sqrt(Math.max(0, 1 - nearest * nearest)), nearest)) -
      SLACK;
  };
}

/** Half a piece of the border in degrees, and a hundredth over the rounding of the directions. */
const SLACK: number = 0.51;

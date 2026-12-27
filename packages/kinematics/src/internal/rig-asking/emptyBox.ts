import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieRigJointMotion,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { readClipRow } from "../clip-fitting/readClipRow";
import type { ICoordinateSpread } from "./ICoordinateSpread";
import type { IRigBox } from "./IRigBox";
import { spreadCoordinates } from "./spreadCoordinates";

/**
 * Tell that no pose of a part of a box is one that the rig can take.
 *
 * A follower keeps its own range, a sum its bounds, a range that another coordinate
 * narrows the widest one that this one allows there, and the swing of a ball its border.
 * A coordinate that is not in the box may have any value of its range.
 *
 * @reference [R. E. Moore, R. B. Kearfott and M. J. Cloud, Introduction to Interval Analysis (SIAM, 2009), Ch. 5 & 8](https://doi.org/10.1137/1.9780898717716): interval constraint propagation and exclusion test for infeasible joint boxes.
 */
export function emptyBox(
  box: IRigBox,
  from: Float64Array,
  to: Float64Array,
): boolean {
  const { rig, coordinates, ranges } = box;
  const { low, high }: ICoordinateSpread = spreadCoordinates(box, from, to);
  const inside: ReadonlySet<number> = new Set(coordinates.counted);
  if (
    coordinates.rules.some(({ coordinate }) => misses(low[coordinate]!, high[coordinate]!, ranges[coordinate]!))
  )
    return true;
  for (const sum of coordinates.sums) {
    const { least, most }: IAutoMovieRigRange = AutoMovieGeometryRigRoomOperations.boundSum(
      sum,
      valuesOf,
    );
    if (misses(least, most, sum)) return true;
  }
  for (const coordinate of coordinates.counted) {
    const { by, motion } = rig.coordinates[coordinate]!;
    if (
      by !== null &&
      misses(low[coordinate]!, high[coordinate]!, roomOver(coordinate))
    )
      return true;
    if (motion === "swing-x" && leavesBorder(coordinate)) return true;
    if (
      motion === "swing-y" &&
      !inside.has(coordinate - 1) &&
      leavesBorder(coordinate - 1)
    )
      return true;
  }
  return false;

  function valuesOf(coordinate: number): IAutoMovieRigRange {
    return inside.has(coordinate)
      ? { least: low[coordinate]!, most: high[coordinate]! }
      : ranges[coordinate]!;
  }

  /** The widest range that a coordinate has anywhere in the box. */
  function roomOver(coordinate: number): IAutoMovieRigRange {
    const { by, least: lowest, most: highest } = rig.coordinates[coordinate]!;
    if (by === null) return { least: lowest, most: highest };
    const other: IAutoMovieRigRange = valuesOf(by.coordinate);
    let [least, most]: [number, number] = [Infinity, -Infinity];
    const ends: number[] = [other.least, other.most];
    for (let row: number = 0; row < by.rows.length; row += 3)
      if (
      by.rows[row]! > other.least &&
      by.rows[row]! < other.most
    )
      ends.push(by.rows[row]!);
    for (const end of ends) {
      least = Math.min(least, readClipRow(by.rows, 3, end, 1));
      most = Math.max(most, readClipRow(by.rows, 3, end, 2));
    }
    return { least: Math.max(least, lowest), most: Math.min(most, highest) };
  }

  /**
   * Whether every swing in the box lies beyond the border of its ball.
   *
   * On an ellipse the one that is nearest to 0 in both parts has the least share. A measured
   * border is asked around the middle of the box, from which no swing is farther than half of its
   * diagonal.
   */
  function leavesBorder(first: number): boolean {
    const { joint } = rig.links[rig.coordinates[first]!.link]!;
    const ball: IAutoMovieRigJointMotion = rig.rig.joints![joint]!.motion;
    if (ball.type !== "ball") return false;
    const [x, y]: readonly [IAutoMovieRigRange, IAutoMovieRigRange] = [
      valuesOf(first),
      valuesOf(first + 1),
    ];
    if (ball.border === undefined)
      return AutoMovieGeometryRigRoomOperations.swingOf(ball, { x: roomOver(first), y: roomOver(first + 1) }, nearest(x), nearest(y)).share >
        1 + ROUNDING;
    const reach: number = AutoMovieGeometryMath.hypot(x.most - x.least, y.most - y.least) /
      2;
    // Beyond half a turn any direction is in reach.
    if (!(reach < 180)) return false;
    const { angle, most } = AutoMovieGeometryRigRoomOperations.borderAround(
      ball,
      (x.least + x.most) / 2,
      (y.least + y.most) / 2,
      reach,
    )!;
    return angle.least > most.most + ROUNDING * (1 + most.most);
  }

  function nearest({ least, most }: IAutoMovieRigRange): number {
    return Math.min(Math.max(0, least), most);
  }

  function misses(
    below: number,
    above: number,
    { least, most }: IAutoMovieRigRange,
  ): boolean {
    return below > most + ROUNDING * (1 +
      Math.abs(most)) ||
      above < least - ROUNDING * (1 +
      Math.abs(least));
  }
}

/** Share of a value by which a bound may be passed as rounding, and degrees or metres near 0. */
const ROUNDING: number = 1e-9;

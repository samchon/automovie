import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometrySortedSearchOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import { cubicLevels } from "../least-work/cubicLevels";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { coordinateValue } from "../motion-measuring/coordinateValue";
import { existenceEdges } from "../motion-measuring/existenceEdges";
import { missingBody } from "../motion-measuring/missingBody";
import { sourceCubics } from "../motion-measuring/sourceCubics";
import type { ILeadBorder } from "./ILeadBorder";
import type { ILeadPlane } from "./ILeadPlane";

/**
 * A coordinate less what others make of it, where that is straight between some borders.
 *
 * Between two knots and two borders the difference is one cubic, so its range is exact.
 *
 * @param borders Places at which another plane can hold, or the seconds of
 *   their crossings for a single leader with an ordered table.
 * @param plane The plane that holds at some values of the leaders.
 */
export function sourceFollower(
  { motion }: IMeasureContext,
  number: number,
  follower: number,
  leaders: readonly number[],
  borders: readonly ILeadBorder[] | ((
    leader: Float64Array,
    duration: number,
  ) => readonly number[]),
  plane: (values: readonly number[], change?: number) => ILeadPlane,
  interval: IAutoMovieMotionInterval,
): IMeasureSource {
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  const leading = (second: number): readonly Float64Array[] => leaders.map(
    (leader) => coordinateCubic(motion, body, leader, second),
  );
  const inside: readonly number[] = [...coordinateKnots(motion, body, [follower, ...leaders], interval), ...existenceEdges(body)]
    .filter((cut) => cut > interval.start && cut < interval.end);
  const knots: readonly number[] = sortSeconds([
    interval.start,
    ...inside,
    interval.end,
  ]);
  const crossings: readonly number[] = knots.slice(1).flatMap((to, index) => {
    const from: number = knots[index]!;
    const cubics: readonly Float64Array[] = leading(from);
    if (typeof borders === "function")
      return borders(cubics[0]!, to - from).map((seconds) => from + seconds);
    return borders.flatMap(({ weights, value }) => {
      const mixed: Float64Array = Float64Array.from([0, 1, 2, 3], (power) =>
        cubics.reduce(
          (sum, one, leader) => sum + weights[leader]! * one[power]!,
          0,
        ),
      );
      return cubicLevels(mixed, to - from, value).map(
        (seconds) => from + seconds,
      );
    });
  });
  const cuts: readonly number[] = sortSeconds([...knots, ...crossings]);
  return sourceCubics(
    body.rig.coordinates[follower]!.unit, cuts, 0,
    (second) => {
      const absent = missingBody(body, second, "right");
      if (absent) return absent;
      const next: number = cuts[AutoMovieGeometrySortedSearchOperations.searchSorted(cuts, second, "right")] ?? second;
      const cubics: readonly Float64Array[] = leading(second);
      // One plane holds up to the next cut, and in the middle no border leaves two to choose from.
      const middle = (next - second) / 2;
      const one = cubics[0]!;
      const { base, slopes, origin } = typeof borders === "function"
        ? plane([one[0]!], middle * (one[1]! + middle * (one[2]! + middle * one[3]!)))
        : plane(cubics.map((curve) => AutoMovieGeometryCubicPieceOperations.cubicValue(curve, 0, middle)));
      return coordinateCubic(motion, body, follower, second).map((
        value,
        power,
      ) => {
        if (power === 0 && origin)
          return value - (base + slopes[0]! * (one[0]! - origin[0]!));
        return value - (power === 0 ? base : 0) - slopes.reduce(
          (sum, slope, leader) => sum + slope * cubics[leader]![power]!, 0,
        );
      });
    },
    (second) => {
      const absent = missingBody(body, second, "left");
      if (absent) return absent;
      const values: readonly number[] = leaders.map((leader) => coordinateValue(motion, body, leader, second, "left"));
      const { base, slopes, origin } = plane(values);
      return coordinateValue(motion, body, follower, second, "left") - slopes.reduce((
        sum,
        slope,
        leader,
      ) => sum + slope * (values[leader]! - (origin?.[leader] ?? 0)), base);
    },
  );
}

function sortSeconds(seconds: readonly number[]): readonly number[] {
  return [...new Set(seconds)].sort((a, b) => a - b);
}

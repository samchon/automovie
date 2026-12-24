import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerVerdict,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearance } from "@automovie/physics";

import type { ICameraLeg } from "./ICameraLeg";

/**
 * Check that a camera keeps more than `clearance` from one shape throughout a
 * closed interval.
 *
 * Between two instants a distance changes by at most the way of the camera and
 * the way of the shape. Half the sum of both distances, less those ways, is
 * therefore a bound on the least distance between them. The interval is halved
 * until the bound decides or no instant lies between.
 *
 * @param speed Upper speed of the shape in metres per second, or null when none
 *   is known.
 * @param distance Metres from a camera place to the shape at a film second.
 */
export function certifyLegs(
  legs: readonly ICameraLeg[],
  start: number,
  end: number,
  speed: number | null,
  clearance: number,
  distance: (place: IAutoMovieVector3, second: number) => number | null,
): IAutoMovieCompilerVerdict {
  const sign: typeof AutoMovieGeometryBinary64Operations.binary64SumProductsSign =
    AutoMovieGeometryBinary64Operations.binary64SumProductsSign;
  function unknown(reason: string): IAutoMovieCompilerVerdict {
    return { type: "undecided", representation: "proxy", reason };
  }
  function check(
    leg: ICameraLeg,
    from: number,
    to: number,
  ): IAutoMovieCompilerVerdict {
    function read(second: number): number | null {
      const place: IAutoMovieVector3 | null = leg.at(second);
      return place && distance(place, second);
    }
    const { way, slack } = leg;
    if (!way || from === to)
      return AutoMoviePhysicsClearance.certify(from, to, 0, speed, clearance, 0, read);
    const ends: [number, number][] = [];
    for (const second of [from, to]) {
      const point: IAutoMovieCompilerVerdict =
        AutoMoviePhysicsClearance.certify(
          second,
          second,
          0,
          0,
          clearance,
          0,
          read,
        );
      if (point.type !== "proof") return point;
      ends.push([second, read(second)!]);
    }
    if (speed === null || !(speed >= 0 &&
      speed < Infinity))
      return unknown("The speed of the shape has no known bound.");
    const stack: [readonly [number, number], readonly [number, number]][] = [
      [ends[0]!, ends[1]!],
    ];
    while (stack.length) {
      const [left, right] = stack.pop()!;
      const [lo, before] = left;
      const [hi, after] = right;
      if (
        sign([[before], [after], [-2, clearance], [-2, slack], [-way(lo, hi)], [-speed, hi], [speed, lo]]) ===
        1
      )
        continue;
      const middle: number = lo + (hi - lo) / 2;
      if (middle === lo || middle === hi)
        return unknown(`No instant lies between ${lo} and ${hi} to decide the distance.`);
      const value: number | null = read(middle);
      if (value === null || !Number.isFinite(value))
        return unknown(`The distance at ${middle} is unresolved.`);
      if (value <= clearance)
        return { type: "violation", representation: "proxy", witness: { filmTime: middle } };
      stack.push([[middle, value], right], [left, [middle, value]]);
    }
    return { type: "proof", representation: "proxy" };
  }
  let verdict: IAutoMovieCompilerVerdict | null = null;
  for (const leg of legs) {
    const from: number = Math.max(start, leg.start);
    const to: number = Math.min(end, leg.end);
    // Legs that only touch the interval belong to its neighbours.
    if (
      !(from < to ||
      (from === to &&
      (start === end ||
      leg.start === leg.end)))
    )
      continue;
    const result: IAutoMovieCompilerVerdict = check(leg, from, to);
    if (result.type === "violation") return result;
    if (!verdict || result.type === "undecided") verdict = result;
  }
  return verdict ?? unknown("The camera has no place in the interval.");
}

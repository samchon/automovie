import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { cutCurve } from "../curve-writing/cutCurve";
import { holdValue } from "../staged-motion/holdValue";

/**
 * Take of a motion what the skins of one body follow over an interval: when the body exists and
 * the values of its coordinates.
 *
 * Where the body stands bends no skin, so it stands in the origin. A change of the motion that
 * leaves these values alone leaves the answer equal. A motion that was cut to the interval
 * already comes back with the same numbers.
 */
export function cutSkinMotion(
  motion: IAutoMovieStagedMotion,
  body: number,
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagedMotion {
  const { id, rig, exists, coordinates, still }: IAutoMovieStagedBody = motion.bodies[body]!;
  const { start, end } = interval;
  const curves: IAutoMovieStagedCurve[] = [];
  const indices = new Map<number, number>();
  const own = coordinates.map((number) => {
    if (number < 0) return -1;
    const previous = indices.get(number);
    if (previous !== undefined) return previous;
    const curve = motion.curves[number];
    if (!curve) return -1;
    const index = curves.push(cutCurve(curve, start, end)) - 1;
    indices.set(number, index);
    return index;
  });
  const place: number = curves.push(holdValue("place", [0, 0, 0], interval)) -
    1;
  const attitude: number = curves.push(holdValue("attitude", [0, 0, 0, 1], interval)) -
    1;
  return {
    type: "staged-motion",
    staging: "",
    digest: "",
    interval,
    curves,
    orders: [{ interval, bodies: Int32Array.of(0) }],
    relations: [],
    events: [],
    instants: [],
    bodies: [{
      id,
      rig,
      exists: exists
        .filter((life) => life.start <= end && life.end >= start)
        .map((life) => ({ start: Math.max(start, life.start), end: Math.min(end, life.end) })),
      coordinates: own,
      still,
      placements: [{ type: "free", interval, place, attitude }],
      loose: [],
    }],
  };
}

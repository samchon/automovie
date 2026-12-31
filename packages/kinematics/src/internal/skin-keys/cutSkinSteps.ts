import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { prepareTravel } from "../staged-motion/prepareTravel";
import type { ISkinSteps } from "./ISkinSteps";

/**
 * Cut an interval into the even steps at which the pose of a skin is read.
 *
 * The interval is cut where a value or a rate jumps, and where the body begins or ceases
 * to exist. A part in which it does not exist is left out.
 *
 * @param motion What the skins of the body follow, as `cutSkinMotion` gives it.
 * @param longest Seconds that no step exceeds.
 */
export function cutSkinSteps({ motion, body, interval, longest }: {
  readonly motion: IAutoMovieStagedMotion;
  readonly body: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly longest: number;
}): readonly ISkinSteps[] {
  const { exists: lives }: IAutoMovieStagedBody = motion.bodies[body]!;
  // The outgoing value of a cut curve can change without a next cubic.
  // Keep the two sides distinct even if every coefficient is constant.
  const terminals: number[] = [];
  for (const index of motion.bodies[body]!.coordinates) {
    const curve = motion.curves[index];
    if (curve?.terminal !== undefined) terminals.push(curve.times.at(-1)!);
  }
  return cut(interval, [...lives.flatMap(({ start, end }) => [start, end]), ...terminals])
    .filter(({ start, end }) => lives.some((life) => life.start <= start && life.end >= end))
    .flatMap((whole): readonly ISkinSteps[] => {
      const { jumps } = prepareTravel({
        movement: { type: "motion", motion },
        bodies: Int32Array.of(body),
        interval: whole,
      }).value;
      return cut(whole, [...jumps]).map((part) => ({
        ...part,
        count: Math.max(1, Math.ceil((part.end - part.start) / longest)),
      }));
    });
}

/** Cut an interval at the seconds inside it. An interval without length stays whole. */
function cut(
  { start, end }: IAutoMovieMotionInterval,
  seconds: readonly number[],
): readonly IAutoMovieMotionInterval[] {
  const inside: readonly number[] = [...new Set(seconds)]
    .filter((second) => second > start && second < end)
    .sort((a, b) => a - b);
  const ends: readonly number[] = [start, ...inside, end];
  return ends.slice(1).map((second, index) => ({
    start: ends[index]!,
    end: second,
  }));
}

import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";

/**
 * Choose the seconds at which the frames of additions are solved.
 *
 * Where a link begins or ends to be held, the difference has to go over from one that moves the
 * link to one that does not. It does so on the free side as fast as the additions change by
 * themselves: over the time in which they grow, or over the mean step between their keys where that
 * is shorter. No key in this time disturbs it, and two such times share what lies between them.
 *
 * @param keys Seconds that the additions need.
 * @param held The links of the bodies that move.
 * @param ramp Seconds over which the additions grow. One that is there at once has 0.
 * @returns Rising, with both ends of the interval.
 */
export function raisingSeconds(
  { start, end }: IAutoMovieMotionInterval,
  keys: readonly number[],
  held: readonly AutoMovieKinematicsMotionAddition.IHeldLink[],
  ramp: number,
): readonly number[] {
  const step: number = keys.length > 1
    ? (Math.max(...keys) - Math.min(...keys)) / (keys.length - 1)
    : 0;
  const pace: number = Math.min(...[ramp, step].filter((seconds) => seconds > 0));
  const borders: readonly IBorder[] = held.flatMap((one): readonly IBorder[] => {
    const others = held.filter(
      (other) => other !== one && other.body === one.body && other.link === one.link,
    );
    const { start: from, end: to } = one.interval;
    // A link that is held on from one statement to the next one is not let go between them.
    return [
      ...(others.some(({ interval }) => interval.start < from && from <= interval.end) ? [] : [{ second: from, toward: -1 as const }]),
      ...(others.some(({ interval }) => interval.start <= to && to < interval.end) ? [] : [{ second: to, toward: 1 as const }]),
    ].filter(({ second }) => start <= second && second <= end);
  });
  const fades: readonly IFade[] = borders.flatMap(({ second, toward }): readonly IFade[] => {
    const room: number = toward < 0 ? second - start : end - second;
    const next: number = Math.min(
      ...borders.map((other) => (other.second - second) * toward).filter((far) => far > 0),
    );
    const width: number = Math.min(pace, room, next / 2);
    return width > 0 ? [{ second, toward, width }] : [];
  });
  const isFading = (key: number): boolean =>
    fades.some(({ second, toward, width }) => {
      const far: number = (key - second) * toward;
      return far > 0 && far < width * (1 + APART);
    });
  const inner: readonly number[] = [
    ...borders.map(({ second }) => second),
    ...fades.map(({ second, toward, width }) => second + toward * width),
    ...keys.filter((key) => !isFading(key)),
  ].filter((second) => start + LEAST < second && second < end - LEAST).sort((a, b) => a - b);
  return [
    start,
    ...inner.filter((second, index) => index === 0 || second - inner[index - 1]! > LEAST),
    end,
  ];
}

/** Part of the time of a fade in which a key would lie too near to its end. */
const APART: number = 0.25;

/** Seconds below which two keys are one. A cubic between them would divide by nearly nothing. */
const LEAST: number = 1e-6;

/** Where a link begins or ends to be held. */
interface IBorder {
  /** The second. */
  readonly second: number;

  /** The side on which it is free, -1 for before. */
  readonly toward: -1 | 1;
}

/** The time beside a border in which the difference goes over. */
interface IFade extends IBorder {
  /** Its seconds. */
  readonly width: number;
}

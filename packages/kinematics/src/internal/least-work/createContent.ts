import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IContent } from "./IContent";

/** Step of a ratio, of a unit direction and of a second. At a lever of 10 m it is 0.6 µm. */
const RATIO: number = AutoMovieGeometryMath.pow(2, -24);

/** Step of an angle, degrees. It is the step of a ratio in radians, on a power of two. */
const ANGLE: number = AutoMovieGeometryMath.pow(2, -18);

/** Share of the greatest length that is the step of a length. */
const LENGTH: number = AutoMovieGeometryMath.pow(2, -20);

/**
 * Begin the content of a problem.
 *
 * Steps are powers of two, so a number that is such a step is kept as it is.
 *
 * @param reach Longest way through the links that are read, metres. Above 1 the step stays
 *   that of 1 m.
 * @param interval Seconds of the span.
 */
export function createContent(
  reach: number,
  interval: IAutoMovieMotionInterval,
): IContent {
  const { start, end } = interval;
  const step: number = LENGTH *
    (reach > 0 ? AutoMovieGeometryMath.pow(2, Math.floor(Math.log2(Math.min(1, reach)))) : 1);
  const words: string[] = [];
  let timed: boolean = false;
  const add = (size: number, values: readonly number[]): void => {
    // A zero has no side here, and what has no bound stays without one.
    for (const value of values)
      words.push(String(Math.round(value / size) + 0));
  };
  const inOrder = (
    parts: readonly ((content: IContent) => void)[],
  ): readonly string[] =>
    parts
      .map((write): string => {
        const part: IContent = createContent(reach, interval);
        write(part);
        return part.read();
      })
      .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0));
  const content: IContent = {
    text: (...some): void => {
      for (const word of some) words.push(String(word));
    },
    lengths: (...values): void => add(step, values),
    ratios: (...values): void => add(RATIO, values),
    values: (unit: AutoMovieStagingUnit, ...values): void =>
      add(unit === "m" ? step : unit === "deg" ? ANGLE : RATIO, values),
    second: (second: number): void =>
      add(RATIO, [(second - start) / (end - start)]),
    place: ({ x, y, z }: IAutoMovieVector3): void => add(step, [x, y, z]),
    attitude: (rotation: IAutoMovieQuaternion): void => {
      const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        rotation,
        { x: 1, y: 0, z: 0 },
      );
      const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        rotation,
        { x: 0, y: 1, z: 0 },
      );
      add(RATIO, [along.x, along.y, along.z, up.x, up.y, up.z]);
    },
    sorted: (parts): void => {
      words.push(`[${inOrder(parts).join(";")}]`);
    },
    least: (ways): void => {
      words.push(`[${inOrder(ways)[0]!}]`);
    },
    lasts: (): void => {
      timed = true;
    },
    read: (): string => {
      const seconds: readonly string[] = timed
        ? ["lasts", String(Math.round((end - start) / RATIO))]
        : [];
      return [...words, ...seconds].join(" ");
    },
  };
  words.push(String(Math.log2(step)));
  return content;
}

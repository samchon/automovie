import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IKeyedAnchor } from "./IKeyedAnchor";
import type { IKeyedPart } from "./IKeyedPart";
import { PLACE_ROUNDING } from "./PLACE_ROUNDING";

/**
 * Divide the way between two stated seconds where it rests.
 *
 * Each part takes time by the root of its length. Among parts that begin and end at rest
 * that has the least squared acceleration of all divisions, and the same greatest one in
 * each of them.
 */
export function keyedPart(
  { at: from, wait }: Pick<IKeyedAnchor, "at" | "wait">,
  to: number,
  all: readonly AutoMovieKinematicsPathTiming.IRest[],
): IKeyedPart {
  const rests: readonly AutoMovieKinematicsPathTiming.IRest[] = all.filter((
    { at },
  ): boolean =>
    at > from + PLACE_ROUNDING && at < to - PLACE_ROUNDING);
  const places: readonly number[] = [
    from,
    ...rests.map(({ at }): number => at),
    to,
  ];
  const ways: readonly number[] = places.slice(1).map(
    (place: number, part: number): number => place - places[part],
  );
  const roots: readonly number[] = ways.map(Math.sqrt);
  const sum: number = roots.reduce(
    (total: number, root: number): number => total + root,
    0,
  );
  return {
    rests,
    waits: rests.reduce(
      (total: number, { seconds }): number => total + seconds,
      wait,
    ),
    ways,
    shares: rests.length === 0
      ? [1]
      : roots.map((root: number): number => root / sum),
  };
}

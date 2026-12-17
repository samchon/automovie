import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { IMovementMove } from "./IMovementMove";
import type { MovementReach } from "./MovementReach";
import { prepareMovementReach } from "./prepareMovementReach";

/** One joint over the whole film. */
export interface IMovementReader {
  /** Its value at a film second: that of the last move begun, or of its first. */
  readonly at: (t: number) => number;

  /** The values it passes through between two film seconds. */
  readonly reach: MovementReach;
}

/**
 * Read a joint's moves as one motion.
 *
 * @param list The joint's moves in film order, at least one.
 * @returns The reader.
 */
export function prepareMovementReader(
  list: readonly IMovementMove[],
): IMovementReader {
  const first: IMovementMove = list[0]!;
  if (list.length === 1) return first;
  const after: (t: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    list.length,
    (i: number): number => list[i]!.start,
  );
  const on = (t: number): number => Math.max(0, after(t) - 1);
  return {
    at: (t: number): number => list[on(t)]!.at(t),
    reach: (from: number, to: number): IAutoMovieAngleRange => {
      const opening: number = on(from);
      const ranges: IAutoMovieAngleRange[] = list
        .slice(opening, on(to) + 1)
        .map((move, i): IAutoMovieAngleRange =>
          move.reach(
            i === 0 ? from : move.start,
            Math.min(to, list[opening + i + 1]?.start ?? Infinity),
          ),
        );
      return prepareMovementReach.hull(
        ranges.flatMap(({ min, max }): number[] => [min, max]),
      );
    },
  };
}

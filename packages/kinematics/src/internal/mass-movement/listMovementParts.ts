import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IMovementPart } from "../least-work/IMovementPart";
import { changesDuring } from "./changesDuring";
import { selectMovement } from "./selectMovement";

/**
 * Cut an interval at every knot of what moves some bodies, and tell where nothing of it moves.
 *
 * @param more Further curves that count, such as those of what is applied.
 */
export function listMovementParts(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: Int32Array,
  more: readonly IAutoMovieStagedCurve[],
  interval: IAutoMovieMotionInterval,
  boundaries: readonly number[] = [],
): readonly IMovementPart[] {
  const { parts, knots } = selectMovement(
    staging,
    pieces,
    bodies,
    more,
    interval,
    boundaries,
  );
  const starts = [...parts].sort((a, b) => a.interval.start - b.interval.start);
  const ends = [...parts].sort((a, b) => a.interval.end - b.interval.end);
  const active: Set<(typeof parts)[number]> = new Set();
  let opening: number = 0;
  let closing: number = 0;
  return knots.slice(1).map((end, index): IMovementPart => {
    const start: number = knots[index]!;
    while (opening < starts.length && starts[opening]!.interval.start < end)
      active.add(starts[opening++]!);
    while (closing < ends.length && ends[closing]!.interval.end <= start)
      active.delete(ends[closing++]!);
    const changes = (curve: IAutoMovieStagedCurve): boolean =>
      changesDuring(curve, { start, end });
    if (more.some(changes)) return { start, end, still: false };
    for (const part of active)
      if (part.curves.some(changes)) return { start, end, still: false };
    return { start, end, still: true };
  });
}

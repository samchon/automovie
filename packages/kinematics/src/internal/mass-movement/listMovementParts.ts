import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IMovementPart } from "../least-work/IMovementPart";
import { changesDuringFrom } from "./changesDuringFrom";
import { listMovingPieces } from "./listMovingPieces";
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
  byBody?: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>,
): readonly IMovementPart[] {
  const { parts, knots } = selectMovement(
    staging,
    pieces,
    bodies,
    more,
    interval,
    boundaries,
    listMovingPieces(staging, pieces, bodies, byBody),
  );
  const starts = [...parts].sort((a, b) => a.interval.start - b.interval.start);
  const ends = [...parts].sort((a, b) => a.interval.end - b.interval.end);
  const active: Set<(typeof parts)[number]> = new Set();
  const moreCursors: Int32Array = new Int32Array(more.length);
  const partCursors: Map<(typeof parts)[number], Int32Array> = new Map();
  let opening: number = 0;
  let closing: number = 0;
  const result: IMovementPart[] = new Array<IMovementPart>(Math.max(0, knots.length - 1));
  for (let index: number = 0; index + 1 < knots.length; ++index) {
    const start: number = knots[index]!;
    const end: number = knots[index + 1]!;
    while (opening < starts.length && starts[opening]!.interval.start < end) {
      const added = starts[opening++]!;
      active.add(added);
      partCursors.set(added, new Int32Array(added.curves.length));
    }
    while (closing < ends.length && ends[closing]!.interval.end <= start) {
      const dropped = ends[closing++]!;
      active.delete(dropped);
      partCursors.delete(dropped);
    }
    let moved: boolean = false;
    for (let i: number = 0; i < more.length; ++i) {
      if (changesDuringFrom(more[i]!, start, end, moreCursors, i)) {
        moved = true;
        break;
      }
    }
    if (!moved) {
      outer: for (const part of active) {
        const cursors: Int32Array = partCursors.get(part)!;
        const { curves } = part;
        for (let i: number = 0; i < curves.length; ++i) {
          if (changesDuringFrom(curves[i]!, start, end, cursors, i)) {
            moved = true;
            break outer;
          }
        }
      }
    }
    result[index] = { start, end, still: !moved };
  }
  return result;
}

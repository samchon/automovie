import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { movementIndex } from "../least-work/movementIndex";

/**
 * The curves of a body that hold at a second as seen from one side, or `null` when
 * none cover it. At the border of all of them the side does not matter.
 */
export function findPieces(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieResolvedPieces | null {
  let border: IAutoMovieResolvedPieces | null = null;
  for (const one of pieces) {
    const { start, end } = one.interval;
    if (one.body !== body || second < start || second > end) continue;
    if (side === "right" ? second < end : second > start) return one;
    border ??= one;
  }
  return border;
}

export namespace findPieces {
  /** Defer grouping until a repeated reader actually needs a piece. */
  export function reader(
    pieces: readonly IAutoMovieResolvedPieces[],
  ): ReturnType<typeof prepare>["at"] {
    let index: ReturnType<typeof prepare> | undefined;
    return (body, second, side) => {
      index ??= prepare(pieces);
      return index.at(body, second, side);
    };
  }

  /** Index a fixed list once for all knots and both sides of a correction. */
  export function prepare(pieces: readonly IAutoMovieResolvedPieces[]) {
    const { byBody, ordered } = movementIndex({ pieces });
    function at(body: number, second: number, side: AutoMovieCompilerSide): IAutoMovieResolvedPieces | null {
      const own = byBody.get(body);
      if (!own) return null;
      if (!ordered.has(body)) return findPieces(own, body, second, side);
      // Starts and ends increase together. On the right, prefer the first
      // piece extending past the knot. At the last end keep the first border.
      const first = (past: boolean): IAutoMovieResolvedPieces | null => {
        let low = 0;
        let high = own.length;
        while (low < high) {
          const middle = low + Math.floor((high - low) / 2);
          const end = own[middle]!.interval.end;
          if (past ? end <= second : end < second) low = middle + 1;
          else high = middle;
        }
        const hit = own[low];
        return hit && hit.interval.start <= second ? hit : null;
      };
      return side === "right" ? first(true) ?? first(false) : first(false);
    }
    return { byBody, at };
  }
}

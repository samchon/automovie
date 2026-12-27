import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

/** Seek the first possible overlay, retaining the priority of runs even when their starts are reversed. */
export function indexOverlays(list: readonly IAutoMovieResolvedPieces[]) {
  const ordered = list.map((piece, priority) => ({ ...piece.interval, piece, priority }))
    .sort((a, b) => a.start - b.start);
  let last = -Infinity;
  const ends = ordered.map(({ end }) => {
    last = Math.max(last, end);
    return last;
  });
  return (
    { start, end }: IAutoMovieMotionInterval,
  ): indexOverlays.IOverlay[] => {
    const point = start === end;
    let lo = 0;
    let hi = ends.length;
    while (lo < hi) {
      const middle = (lo + hi) >>> 1;
      if (point ? ends[middle]! < start : ends[middle]! <= start)
        lo = middle + 1;
      else hi = middle;
    }
    const found: indexOverlays.IOverlay[] = [];
    for (let i = lo; i < ordered.length; ++i) {
      const row = ordered[i]!;
      if (point ? row.start > end : row.start >= end) break;
      if (point ? row.end >= start : row.end > start) found.push(row);
    }
    return found;
  };
}

export namespace indexOverlays {
  /** A piece with its original position in the correction order. */
  export interface IOverlay extends IAutoMovieMotionInterval {
    readonly piece: IAutoMovieResolvedPieces;
    readonly priority: number;
  }

  /** Apply each overlapping correction in the order it was made. */
  export function byPriority(a: IOverlay, b: IOverlay): number {
    return a.priority - b.priority;
  }
}

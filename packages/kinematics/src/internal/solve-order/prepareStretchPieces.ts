import type { IPiece } from "./IPiece";

/** Index the chronological pieces of each body and loose request once. */
export function prepareStretchPieces(pieces: readonly IPiece[]) {
  const lists: number[][] = [];
  pieces.forEach(({ body }, index: number): void => {
    (lists[body] ??= []).push(index);
  });
  const empty: readonly number[] = [];
  const of = (body: number): readonly number[] => lists[body] ?? empty;

  /** At a cut the incoming piece owns the reading. Only contacts can outlast their target. */
  function at(body: number, second: number, extend: boolean): number | undefined {
    const own: readonly number[] = of(body);
    if (own.length === 0) return undefined;
    let low: number = 0;
    let high: number = own.length - 1;
    while (low < high) {
      const middle: number = low + Math.floor((high - low) / 2);
      if (pieces[own[middle]!]!.end < second) low = middle + 1;
      else high = middle;
    }
    const index: number = own[low]!;
    const piece: IPiece = pieces[index]!;
    return (piece.start < second || (piece.isFirst && piece.start === second)) &&
      (extend || second <= piece.end) ? index : undefined;
  }

  return { of, at };
}

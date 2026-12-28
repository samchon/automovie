import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { indexPiecesByBody } from "./indexPiecesByBody";

/** Keep the grouping with this movement only. A different piece list needs its own lookup. */
export function movementIndex(props: {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly indexMovement?: () => ReturnType<typeof group>;
}): ReturnType<typeof group> {
  const prepared = props.indexMovement?.();
  return prepared?.pieces === props.pieces ? prepared : group(props.pieces);
}

function group(pieces: readonly IAutoMovieResolvedPieces[]) {
  const byBody = indexPiecesByBody(pieces);
  const holders = new Map<number, Set<number>>();
  const ordered = new Set<number>();
  for (const [body, own] of byBody) {
    if (own.length > 1 && own.every((one, i) => i === 0 ||
        (own[i - 1]!.interval.start <= one.interval.start && own[i - 1]!.interval.end <= one.interval.end)))
      ordered.add(body);
    for (const one of own) {
      if (one.place === null || one.holder < 0) continue;
      let set = holders.get(body);
      if (set === undefined) holders.set(body, set = new Set());
      set.add(one.holder);
    }
  }
  return { pieces, byBody, holders, ordered };
}

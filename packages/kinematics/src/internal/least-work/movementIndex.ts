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
  const ordered = new Set<number>();
  for (const [body, own] of byBody)
    if (own.length > 1 && own.every((one, i) => i === 0 ||
        (own[i - 1]!.interval.start <= one.interval.start && own[i - 1]!.interval.end <= one.interval.end)))
      ordered.add(body);
  let holders: ReadonlyMap<number, ReadonlySet<number>> | undefined;
  return {
    pieces,
    byBody,
    ordered,
    /** A piece can look its holder up on demand, so only a question about holders reads them. */
    get holders(): ReadonlyMap<number, ReadonlySet<number>> {
      holders ??= holdersOf(byBody);
      return holders;
    },
  };
}

function holdersOf(
  byBody: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]>,
): ReadonlyMap<number, ReadonlySet<number>> {
  const holders = new Map<number, Set<number>>();
  for (const [body, own] of byBody)
    for (const { place, holder } of own) {
      if (place === null || holder < 0) continue;
      let set = holders.get(body);
      if (set === undefined) holders.set(body, set = new Set());
      set.add(holder);
    }
  return holders;
}

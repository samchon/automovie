import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

// The deck's width across the sled: its declared width, or its footprint's
// spread along the sled's X.
export function span(deck: IAutoMovieAffordance): number {
  if (deck.width !== undefined) return deck.width;
  const xs: number[] = (deck.extent ?? []).map(
    (point: IAutoMovieVector3): number => point.x,
  );
  return xs.length === 0 ? 0 : Math.max(...xs) - Math.min(...xs);
}

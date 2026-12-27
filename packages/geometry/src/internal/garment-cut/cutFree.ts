import type { IAutoMovieGarmentEdge } from "@automovie/interface";

/** The opening that an edge bounds at a share of its length, or nothing where something is sewn to it. */
export function cutFree(
  { opening, loose = [] }: Pick<IAutoMovieGarmentEdge, "opening" | "loose">,
  share: number,
): string | undefined {
  return opening ??
    loose.find(({ from, to }) => from < share && share < to)?.opening;
}

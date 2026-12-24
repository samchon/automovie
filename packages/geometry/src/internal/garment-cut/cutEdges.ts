import type {
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
} from "@automovie/interface";

/** Every edge to which something can be sewn: the runs of the outline, then the lips of the openings. */
export function cutEdges(
  { edges, openings = [] }: Pick<IAutoMovieGarmentPanel, "edges" | "openings">,
): readonly IAutoMovieGarmentEdge[] {
  return [...edges, ...openings.flatMap(({ lips }) => lips)];
}

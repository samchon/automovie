import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

/** The closed ring that each opening inside a panel cuts out of its cloth. */
export function cutGaps(
  { openings = [] }: Pick<IAutoMovieGarmentPanel, "openings">,
): IAutoMovieVector2[][] {
  return openings.map(({ lips }) =>
    lips.flatMap(({ points }) => points.slice(1)),
  );
}

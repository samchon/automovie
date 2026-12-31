import type {
  IAutoMovieModelFigures,
  IAutoMovieModelSource,
} from "@automovie/interface";

/** Collect the read figures of one dimension and any stated enclosing bounds. */
export function declareDrawAcross<Dimension extends string>(
  rows: IAutoMovieModelFigures<Dimension>["rows"],
  dimension: Dimension,
  source: IAutoMovieModelSource,
  fixed: Pick<IAutoMovieModelFigures<Dimension>, "least" | "most"> = {},
): IAutoMovieModelFigures<Dimension> {
  return {
    rows,
    dimension,
    unit: "m",
    source,
    ...fixed,
  };
}

import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Two or more shared sources that one size rests on, as one source.
 *
 * @param first One of them.
 * @param second Another one.
 * @param more Any further ones.
 */
export function together(
  first: IAutoMovieModelSource,
  second: IAutoMovieModelSource,
  ...more: readonly IAutoMovieModelSource[]
): IAutoMovieModelSource.ISeveral {
  const all: readonly IAutoMovieModelSource[] = [first, second, ...more];
  const reads: string = all
    .flatMap((source) =>
      source.type === "several" && source.reads !== undefined ? [source.reads] : [],
    )
    .join("; ");
  return {
    type: "several",
    sources: all.flatMap((source) =>
      source.type === "several" ? source.sources : [source],
    ) as unknown as IAutoMovieModelSource.ISeveral["sources"],
    ...(reads === "" ? {} : { reads }),
  };
}

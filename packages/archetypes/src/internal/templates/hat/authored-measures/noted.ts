import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * A source with what one size takes from it, such as the clause or the drawing it
 * was read in.
 *
 * @param source The source that several sizes share.
 * @param reads What this size takes from it, after what the source already says.
 */
export function noted(
  source: IAutoMovieModelSource,
  reads: string,
): IAutoMovieModelSource {
  if (source.type === "estimate")
    return { ...source, reason: `${source.reason}: ${reads}` };
  return {
    ...source,
    reads: source.reads === undefined ? reads : `${source.reads}: ${reads}`,
  };
}

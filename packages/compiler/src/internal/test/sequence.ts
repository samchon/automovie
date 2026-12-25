import type { IAutoMovieCompilerLocation, IAutoMovieSequence } from "@automovie/interface";

/** A film without a picture, which has a name and nothing else to read. */
export function sequence(id: string, name: string | null = null, location?: IAutoMovieCompilerLocation): IAutoMovieSequence {
  return {
    type: "sequence", id, name, ...(location && { location }),
    rate: { numerator: 24, denominator: 1 }, entries: [],
  };
}

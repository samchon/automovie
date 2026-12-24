import type { IAutoMovieSequence } from "@automovie/interface";

/** A film without a picture, which has a name and nothing else to read. */
export function sequence(id: string, name: string | null = null, line: number = 1): IAutoMovieSequence {
  return {
    type: "sequence", id, name, location: { file: id + ".ts", line, column: 1 },
    rate: { numerator: 24, denominator: 1 }, entries: [],
  };
}

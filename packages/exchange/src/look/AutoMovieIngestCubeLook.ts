import type { IAutoMovieFilmLook } from "@automovie/interface";

import { readCubeLook } from "../internal/look/readCubeLook";

/** Decodes the `.cube` look-up tables that grading programs write. */
export namespace AutoMovieIngestCubeLook {
  /**
   * Reads a one-dimensional table, a three-dimensional one, or both.
   *
   * @param text Text of the file.
   * @param input What the tables are indexed by, which the file does not say:
   *   the encoded picture, or the light within a range of stops.
   * @returns The look for `IAutoMovieFilmOptics.look`.
   * @throws At the first line the format does not allow, or when the number of
   *   values is not the one the sizes ask for.
   */
  export function decode(
    text: string,
    input: IAutoMovieFilmLook["input"] = "picture",
  ): IAutoMovieFilmLook {
    return readCubeLook(text, input);
  }
}

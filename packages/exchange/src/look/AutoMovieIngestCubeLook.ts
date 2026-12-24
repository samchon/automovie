import type { IAutoMovieFilmLook } from "@automovie/interface";

import { readCubeLook } from "../internal/look/readCubeLook";
import type { IAutoMovieGltfInspection } from "../model/IAutoMovieGltfInspection";

/** Decodes the `.cube` look-up tables that grading programs write. */
export namespace AutoMovieIngestCubeLook {
  /**
   * Reads a one-dimensional table, a three-dimensional one, or both.
   *
   * A line that the format does not allow is ignored, and a table with too few values
   * leaves the colours of the missing ones as they are. The findings of the look name
   * the line.
   *
   * @param text Text of the file.
   * @param input What the tables are indexed by, which the file does not say:
   *   the encoded picture, or the light within a range of stops.
   * @returns The look for `IAutoMovieFilmOptics.look`.
   * @throws For a file without the usable size of a table.
   */
  export function decode(
    text: string,
    input: IAutoMovieFilmLook["input"] = "picture",
  ): ILook {
    return readCubeLook(text, input);
  }

  /** A look read from a file. */
  export interface ILook extends IAutoMovieFilmLook {
    /** What breaks the format and how it was read. Absent if nothing does. */
    readonly findings?: IAutoMovieGltfInspection.IFinding[];
  }
}

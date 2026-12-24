import type { IAutoMovieRgbImage } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/** One image of a file and where it ends. */
export interface IPpmReading {
  image: IAutoMovieRgbImage;

  /** Byte after the raster, at most the length of the file. */
  end: number;

  /** What breaks the format and how it was read. */
  findings: IAutoMovieGltfInspection.IFinding[];
}

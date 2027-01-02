import { AutoMovieGeometryModel } from "@automovie/geometry";

/**
 * Use the same expansion for forwarded names and their declaring child.
 * Only binding reports findings, at each occurrence's own declaration path.
 */
export const createPartGroupReader: typeof AutoMovieGeometryModel.createPartGroupReader =
  AutoMovieGeometryModel.createPartGroupReader;

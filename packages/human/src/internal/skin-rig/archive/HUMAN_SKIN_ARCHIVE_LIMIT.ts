import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Bytes that the local cache host accepts in one archive: one GiB. */
export const HUMAN_SKIN_ARCHIVE_LIMIT: number = AutoMovieGeometryMath.pow(
  1024,
  3,
);

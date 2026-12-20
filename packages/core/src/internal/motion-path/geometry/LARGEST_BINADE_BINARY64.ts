import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** Where the largest finite binade begins. */
export const LARGEST_BINADE_BINARY64: number = powBinary64(2, 1023);

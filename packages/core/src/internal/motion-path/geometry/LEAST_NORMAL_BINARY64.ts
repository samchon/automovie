import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/** The least positive normal double. */
export const LEAST_NORMAL_BINARY64: number = powBinary64(2, -1022);

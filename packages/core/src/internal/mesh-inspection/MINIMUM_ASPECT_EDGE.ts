import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/* Within these edge magnitudes, squared lengths keep a finite working range. */
export const MINIMUM_ASPECT_EDGE: number = powBinary64(2, -500);

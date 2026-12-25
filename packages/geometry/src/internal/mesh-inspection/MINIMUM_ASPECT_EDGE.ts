import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/* Within these edge magnitudes, squared lengths keep a finite working range. */
export const MINIMUM_ASPECT_EDGE: number = powBinary64(2, -500);

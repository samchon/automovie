import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/*
 * Largest difference the filter accepts: a fourth power stays below 2^800,
 * inside the finite range.
 */
export const SOLID_CHART_LARGEST_DIFFERENCE: number = powBinary64(2, 200);

import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/*
 * Smallest nonzero difference the filter accepts: a fourth power stays above
 * 2^-800, inside the normal range; a representation boundary, not a geometry
 * tolerance.
 */
export const SOLID_CHART_SMALLEST_DIFFERENCE: number = powBinary64(2, -200);

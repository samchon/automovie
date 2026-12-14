import { powBinary64 } from "../binary64/binary64Operations";

/*
 * Smallest nonzero difference the filter accepts: a fourth power stays above
 * 2^-800, inside the normal range; a representation boundary, not a geometry
 * tolerance.
 */
export const SOLID_CHART_SMALLEST_DIFFERENCE: number = powBinary64(2, -200);

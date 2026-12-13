import { powBinary64 } from "../binary64/binary64Operations";

/*
 * Largest difference the filter accepts: a fourth power stays below 2^800,
 * inside the finite range.
 */
export const SOLID_CHART_LARGEST_DIFFERENCE: number = powBinary64(2, 200);

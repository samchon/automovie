import { TABLE_WIDTH } from "./TABLE_WIDTH";

/**
 * Maximum knot count within the portable 32-bit packed array length.
 */
export const TABLE_KNOTS: number = Math.floor(0xffff_ffff / TABLE_WIDTH);

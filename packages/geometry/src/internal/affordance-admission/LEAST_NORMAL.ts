import { powBinary64 } from "../binary64/binary64Operations";

/**
 * IEEE 754 binary64's first positive value with all 53 significand bits.
 */
export const LEAST_NORMAL: number = powBinary64(2, -1022);

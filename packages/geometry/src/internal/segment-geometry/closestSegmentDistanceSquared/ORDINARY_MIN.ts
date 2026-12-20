import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * Least squared norm compared directly, away from the underflow edge.
 * Ambiguous comparisons use the old scaled norm.
 */
export const ORDINARY_MIN: number = powBinary64(2, -1000);

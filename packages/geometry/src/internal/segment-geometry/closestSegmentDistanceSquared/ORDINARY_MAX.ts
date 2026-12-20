import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * Greatest squared norm compared directly, away from the overflow edge.
 * Ambiguous comparisons use the old scaled norm.
 */
export const ORDINARY_MAX: number = powBinary64(2, 1000);

import { powBinary64 } from "../binary64/binary64Operations";

/** Magnitude up to which two factors are split and multiplied without an overflow. */
export const SAFE_OPERAND_BOUND: number = powBinary64(2, 500);

import { powBinary64 } from "../binary64/binary64Operations";

/**
 * Wide binary64 norm bounds proving the original component gate returns one.
 */
export const ORDINARY_QUATERNION_SQUARED_MIN: number = powBinary64(2, -1000);

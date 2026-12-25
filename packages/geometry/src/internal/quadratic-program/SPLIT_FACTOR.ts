import { powBinary64 } from "../binary64/binary64Operations";

/** Factor that splits a binary64 significand into two halves, after Dekker, `2^27 + 1`. */
export const SPLIT_FACTOR: number = powBinary64(2, 27) + 1;

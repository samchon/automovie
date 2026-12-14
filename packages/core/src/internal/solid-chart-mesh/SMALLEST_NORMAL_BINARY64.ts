import { powBinary64 } from "../binary64/binary64Operations";

/*
 * Smallest normal binary64 magnitude; a representation boundary, not a geometry
 * tolerance.
 */
export const SMALLEST_NORMAL_BINARY64: number = powBinary64(2, -1022);

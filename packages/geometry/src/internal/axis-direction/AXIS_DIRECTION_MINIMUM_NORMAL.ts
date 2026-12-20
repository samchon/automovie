import { powBinary64 } from "../binary64/binary64Operations";

/**
 * Smallest normal binary64 magnitude.
 *
 * A representation boundary, not an axis length or anatomical tolerance.
 */
export const AXIS_DIRECTION_MINIMUM_NORMAL: number = powBinary64(2, -1022);

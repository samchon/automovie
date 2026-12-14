import { powBinary64 } from "../../binary64/binary64Operations";

/** The smallest normal binary64 magnitude. */
export const MINIMUM_NORMAL_SCALE: number = powBinary64(2, -1022);

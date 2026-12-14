import { powBinary64 } from "../../binary64/binary64Operations";

/** The least positive normal double. */
export const LEAST_NORMAL_BINARY64: number = powBinary64(2, -1022);

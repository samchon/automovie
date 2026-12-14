import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * Width of the capsule's escape-arc bracket: binary64's resolution of one, 53
 * halvings of the whole arc.
 */
export const RESOLUTION: number = powBinary64(2, -53);

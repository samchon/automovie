import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * The greatest parameter a share is sought below: `1 - 2^-40`, where the
 * signed chord has become negative. Its chord ratio is the open lower
 * endpoint of the inverse.
 */
export const PINNED_ELASTICA_HIGHEST: number = 1 - powBinary64(2, -40);

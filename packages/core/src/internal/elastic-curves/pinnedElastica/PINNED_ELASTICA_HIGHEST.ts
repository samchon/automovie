import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * The greatest parameter a share is sought below: `1 - 2^-40`, where the
 * chord has passed through the rod's ends and back (`d / L` about -0.93).
 */
export const PINNED_ELASTICA_HIGHEST: number = 1 - powBinary64(2, -40);

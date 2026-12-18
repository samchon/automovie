import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
/**
 * Cells along the side of the square that a ground is divided in, a power of two.
 * A pair of lattice coordinates then fits one exact binary64 integer.
 */
export const GROUND_LATTICE: number = powBinary64(2, 25);

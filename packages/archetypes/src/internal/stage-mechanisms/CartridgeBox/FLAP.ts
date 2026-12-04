import type { IFlap } from "./IFlap";

/**
 * A cartridge box's flap's opening, degrees, and its thickness, metres:
 * estimates, the manual giving the flap's width only (searched: the 1841 and
 * 1850 Ordnance Manuals; records-cartridge-pouch.md).
 */
export const FLAP: Readonly<IFlap> = {
  open: 150,
  thickness: 0.004,
};

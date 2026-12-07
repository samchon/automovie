import type { ICartridgeBoxFlap } from "./ICartridgeBoxFlap";

/**
 * A cartridge box's flap's opening, degrees, and its thickness, metres:
 * estimates, the manual giving the flap's width only (searched: the 1841 and
 * 1850 Ordnance Manuals; records-cartridge-pouch.md).
 */
export const CARTRIDGE_BOX_FLAP: Readonly<ICartridgeBoxFlap> = {
  open: 150,
  thickness: 0.004,
};

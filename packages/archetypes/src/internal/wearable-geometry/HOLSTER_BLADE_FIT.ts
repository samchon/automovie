import type { IHolsterBladeFit } from "./IHolsterBladeFit";

/**
 * How much longer and wider than its blade a scabbard or a sheath is made,
 * metres: Wulflund's 1.5 and 2 cm.
 */
export const HOLSTER_BLADE_FIT: Readonly<IHolsterBladeFit> = {
  length: 0.015,
  width: 0.02,
};

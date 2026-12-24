import type { IHolsterBladeFit } from "./IHolsterBladeFit";

/**
 * How much longer and wider than its blade a scabbard is made, metres.
 *
 * @reference https://www.wulflund.com/weapons/swords/sword-accessories/scabbard-with-a-wooden-core.html
 *   A wood-core scabbard is about 1.5 cm longer and 2 cm wider than its blade.
 */
export const HOLSTER_BLADE_FIT: Readonly<IHolsterBladeFit> = {
  length: 0.015,
  width: 0.02,
};

import type { IStagePoleBladePropBlade } from "./IStagePoleBladePropBlade";

/**
 * Digital silhouettes based on the Palace Museum's Qing yanyuedao, Royal
 * Armouries XXVIL.50, and Met 49.120.13. The serpent outline is a screen
 * interpretation of the literary name in Romance of the Three Kingdoms, ch. 1.
 * Each spans its whole length and width: a height runs from 0 at the shaft to 1
 * at the tip, and left and right are shares of the width from its axis.
 */
export const STAGE_POLE_BLADE_PROP_BLADES: Readonly<
  Record<
    "longBlade" | "crescentBlade" | "sideBlade" | "serpentBlade",
    IStagePoleBladePropBlade
  >
> = {
  longBlade: {
    sections: [
      [0, -0.28, 0.28],
      [0.26, -0.5, 0.5],
      [0.74, -0.42, 0.42],
      [1, -0.11, 0.11],
    ],
    edge: 1,
    tip: 3,
    rear: 5,
  },
  crescentBlade: {
    sections: [
      [0, -0.17, 0.18],
      [0.34, -0.3, 0.48],
      [0.68, -0.13, 0.7],
      [0.9, 0.26, 0.69],
      [1, 0.53, 0.64],
    ],
    edge: 1,
    tip: 4,
    rear: 7,
  },
  sideBlade: {
    sections: [
      [0, -0.48, 0.48],
      [0.53, -0.5, 0.5],
      [1, -0.17, 0.17],
    ],
    edge: 0,
    tip: 2,
    rear: 4,
  },
  serpentBlade: {
    sections: [
      [0, -0.2, 0.2],
      [0.26, -0.52, -0.09],
      [0.53, -0.17, 0.23],
      [0.76, 0.09, 0.48],
      [1, -0.06, 0.1],
    ],
    edge: 2,
    tip: 4,
    rear: 6,
  },
};

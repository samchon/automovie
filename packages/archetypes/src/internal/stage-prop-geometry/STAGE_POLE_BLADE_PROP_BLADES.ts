import type { AutoMovieArchetypeStagePoleBladeProp } from "../../models/props/equipment/AutoMovieArchetypeStagePoleBladeProp";
import type { IStagePoleBladePropBlade } from "./IStagePoleBladePropBlade";

/**
 * Digital silhouettes based on the Palace Museum's Qing yanyuedao, Royal
 * Armouries XXVIL.50, and Met 49.120.13. The serpent outline is a screen
 * interpretation of the literary name in Romance of the Three Kingdoms, ch. 1.
 */
export const STAGE_POLE_BLADE_PROP_BLADES: Readonly<
  Record<AutoMovieArchetypeStagePoleBladeProp.Kind, IStagePoleBladePropBlade>
> = {
  longBlade: {
    sections: [
      [0.62, -0.018, 0.018],
      [0.72, -0.032, 0.032],
      [0.9, -0.027, 0.027],
      [1, -0.007, 0.007],
    ],
    edge: 1,
  },
  crescentBlade: {
    sections: [
      [0.62, -0.02, 0.021],
      [0.75, -0.035, 0.057],
      [0.88, -0.015, 0.083],
      [0.96, 0.031, 0.082],
      [1, 0.062, 0.075],
    ],
    edge: 1,
  },
  sideBlade: {
    sections: [
      [0.69, -0.02, 0.02],
      [0.855, -0.021, 0.021],
      [1, -0.007, 0.007],
    ],
    edge: 0,
  },
  serpentBlade: {
    sections: [
      [0.62, -0.016, 0.016],
      [0.72, -0.042, -0.007],
      [0.82, -0.014, 0.019],
      [0.91, 0.007, 0.039],
      [1, -0.005, 0.008],
    ],
    edge: 2,
  },
};

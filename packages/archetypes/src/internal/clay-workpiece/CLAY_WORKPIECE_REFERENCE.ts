import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";

/**
 * Authored layouts of one lump of clay through its stages; nothing was
 * measured. The mass is the same in each, and the sizes are chosen so that the
 * clay fills about the same volume throughout.
 */
export const CLAY_WORKPIECE_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeClayWorkpiece.Kind,
    Readonly<Record<AutoMovieArchetypeClayWorkpiece.Dimension, number>>
  >
> = {
  mound: {
    baseDiameter: 0.09,
    bellyDiameter: 0.1,
    rimDiameter: 0.03,
    floorDiameter: 0.003,
    hollowDiameter: 0.003,
    mouthDiameter: 0.003,
    height: 0.072,
    floorThickness: 0.012,
    mass: 0.85,
  },
  opened: {
    baseDiameter: 0.09,
    bellyDiameter: 0.105,
    rimDiameter: 0.095,
    floorDiameter: 0.04,
    hollowDiameter: 0.045,
    mouthDiameter: 0.05,
    height: 0.065,
    floorThickness: 0.012,
    mass: 0.85,
  },
  cylinder: {
    baseDiameter: 0.09,
    bellyDiameter: 0.094,
    rimDiameter: 0.09,
    floorDiameter: 0.07,
    hollowDiameter: 0.074,
    mouthDiameter: 0.07,
    height: 0.155,
    floorThickness: 0.012,
    mass: 0.85,
  },
  vessel: {
    baseDiameter: 0.09,
    bellyDiameter: 0.15,
    rimDiameter: 0.11,
    floorDiameter: 0.074,
    hollowDiameter: 0.134,
    mouthDiameter: 0.094,
    height: 0.13,
    floorThickness: 0.012,
    mass: 0.85,
  },
};

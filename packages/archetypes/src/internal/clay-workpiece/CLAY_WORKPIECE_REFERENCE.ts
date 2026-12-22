import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";

/** Authored layouts for each form of clay; nothing was measured. */
export const CLAY_WORKPIECE_REFERENCE: Readonly<{
  mound: Readonly<
    Record<AutoMovieArchetypeClayWorkpiece.MoundDimension, number>
  >;
  vessel: Readonly<
    Record<AutoMovieArchetypeClayWorkpiece.VesselDimension, number>
  >;
}> = {
  mound: {
    baseDiameter: 0.14,
    shoulderDiameter: 0.1,
    height: 0.1,
    mass: 1.5,
  },
  vessel: {
    baseDiameter: 0.1,
    rimDiameter: 0.14,
    height: 0.16,
    wallThickness: 0.008,
    floorThickness: 0.012,
    mass: 0.9,
  },
};

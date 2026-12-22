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
    baseDiameter: 0.13,
    bellyDiameter: 0.15,
    height: 0.11,
    mass: 2.8,
  },
  vessel: {
    baseDiameter: 0.09,
    bellyDiameter: 0.15,
    rimDiameter: 0.11,
    height: 0.13,
    wallThickness: 0.008,
    floorThickness: 0.012,
    mass: 0.85,
  },
};

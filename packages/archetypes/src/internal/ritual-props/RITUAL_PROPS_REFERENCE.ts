import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";

/** One layout of each prop. The sizes are estimates that an author can state over. */
export const RITUAL_PROPS_REFERENCE: Readonly<{
  meditationCushion: Readonly<
    Record<AutoMovieArchetypeRitualProps.MeditationCushionDimension, number>
  >;
  prayerMat: Readonly<
    Record<AutoMovieArchetypeRitualProps.PrayerMatDimension, number>
  >;
  incenseStick: Readonly<
    Record<AutoMovieArchetypeRitualProps.IncenseStickDimension, number>
  >;
  incenseBurner: Readonly<
    Record<AutoMovieArchetypeRitualProps.IncenseBurnerDimension, number>
  >;
}> = {
  meditationCushion: {
    diameter: 0.33,
    height: 0.18,
    mass: 1.8,
  },
  prayerMat: {
    width: 0.7,
    length: 1.15,
    thickness: 0.006,
    kneeDistance: 0.42,
    palmDistance: 0.9,
    foreheadDistance: 1,
    zoneWidth: 0.4,
    zoneDepth: 0.14,
    mass: 0.8,
  },
  incenseStick: {
    length: 0.23,
    coreDiameter: 0.0015,
    coatedDiameter: 0.004,
    bareLength: 0.04,
    mass: 0.001,
  },
  incenseBurner: {
    diameter: 0.1,
    height: 0.055,
    wallThickness: 0.004,
    floorThickness: 0.005,
    ashDepth: 0.03,
    footHeight: 0.012,
    footDiameter: 0.014,
    mass: 0.8,
  },
};

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";

/** The turn of the wall from its foot to its belly, and the lip's rounding. */
const FOOT = {
  foot: [
    { up: 0.3, into: 0.5 },
    { up: 0.6, into: 0.84 },
  ],
  round: 0.25,
} as const;

/**
 * The profile of each stage: a dome, a bowl, a cylinder, a pot. They are
 * estimates that an author can state over.
 */
export const CLAY_WORKPIECE_PROFILES: Readonly<
  Record<
    AutoMovieArchetypeClayWorkpiece.Kind,
    AutoMovieArchetypeClayWorkpiece.IProfile
  >
> = {
  mound: {
    ...FOOT,
    belly: 0.3,
    shoulder: [
      { up: 0.55, into: 0.07 },
      { up: 0.75, into: 0.26 },
      { up: 0.9, into: 0.58 },
      { up: 0.98, into: 1 },
    ],
  },
  opened: {
    ...FOOT,
    belly: 0.35,
    shoulder: [
      { up: 0.55, into: 0.2 },
      { up: 0.7, into: 0.5 },
      { up: 0.85, into: 0.85 },
      { up: 0.95, into: 1 },
    ],
  },
  cylinder: {
    ...FOOT,
    belly: 0.4,
    shoulder: [
      { up: 0.55, into: 0.25 },
      { up: 0.7, into: 0.5 },
      { up: 0.85, into: 0.8 },
      { up: 0.95, into: 1 },
    ],
  },
  vessel: {
    ...FOOT,
    belly: 0.42,
    shoulder: [
      { up: 0.6, into: 0.18 },
      { up: 0.75, into: 0.58 },
      { up: 0.87, into: 0.92 },
      { up: 0.95, into: 1 },
    ],
  },
};

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";

/** One drawn profile of the wall, in shares of its height above the floor. */
interface IClayProfile {
  /** Where the wall is widest. */
  readonly belly: number;

  /**
   * The wall above its belly. `up` is the height's share, and `into` how far
   * the diameters have gone from the belly's to the rim's. Every stage has the
   * same number of rows, so that one stage can be worked into the next.
   */
  readonly shoulder: readonly [IClayRow, IClayRow, IClayRow, IClayRow];
}

interface IClayRow {
  readonly up: number;
  readonly into: number;
}

/** The authored profile of each stage: a dome, a bowl, a cylinder, a pot. */
export const CLAY_WORKPIECE_PROFILES: Readonly<
  Record<AutoMovieArchetypeClayWorkpiece.Kind, IClayProfile>
> = {
  mound: {
    belly: 0.3,
    shoulder: [
      { up: 0.55, into: 0.07 },
      { up: 0.75, into: 0.26 },
      { up: 0.9, into: 0.58 },
      { up: 0.98, into: 1 },
    ],
  },
  opened: {
    belly: 0.35,
    shoulder: [
      { up: 0.55, into: 0.2 },
      { up: 0.7, into: 0.5 },
      { up: 0.85, into: 0.85 },
      { up: 0.95, into: 1 },
    ],
  },
  cylinder: {
    belly: 0.4,
    shoulder: [
      { up: 0.55, into: 0.25 },
      { up: 0.7, into: 0.5 },
      { up: 0.85, into: 0.8 },
      { up: 0.95, into: 1 },
    ],
  },
  vessel: {
    belly: 0.42,
    shoulder: [
      { up: 0.6, into: 0.18 },
      { up: 0.75, into: 0.58 },
      { up: 0.87, into: 0.92 },
      { up: 0.95, into: 1 },
    ],
  },
};

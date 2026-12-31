import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

const { INCH } = AutoMovieArchetypeUnits;

/** Installed test pieces, including the mass of both posts and their rope together. */
export const OBSTACLE_INPUTS = {
  crosstie: { mass: 90 },
  sandbag: { mass: 18 },
  jerseyBarrier: {},
  ropeAndPosts: {
    length: 72 * INCH, height: 40 * INCH, post: 2.75 * INCH,
    base: 14.5 * INCH, ropeDiameter: 1.5 * INCH, plate: 0.03, mass: 20,
  },
  crowdBarrier: {
    length: 90 * INCH, height: 43 * INCH, tube: 1.5 * INCH, spacing: 4 * INCH,
    foot: 0.6, bottomRail: 0.15, picket: 0.016, mass: 13,
  },
} as const;

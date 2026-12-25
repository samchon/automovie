import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";

/** How a rollator is made. The sizes are estimates that an author can state over. */
export const ROLLATOR_BUILD: AutoMovieArchetypeWalker.IRollatorBuild = {
  grip: 1.3,
  rod: 0.6,
  crown: 1.2,
  crownRise: 1,
  inset: 0.6,
  lever: { drop: 2, reach: 0.8, stop: 0.5 },
  leverBehind: 1,
  gripBehind: 2,
  rim: 0.8,
  rimWidth: 0.5,
  axle: 0.8,
  seat: 0.5,
  seatAhead: 1,
  seatBevel: 0.1,
  trail: 0.15,
};

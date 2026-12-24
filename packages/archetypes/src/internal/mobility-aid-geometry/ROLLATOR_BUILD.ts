import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";

/** How a rollator is made. All of it is authored: none was measured. */
export const ROLLATOR_BUILD: AutoMovieArchetypeWalker.IRollatorBuild = {
  grip: 1.3,
  rod: 0.6,
  crown: 1.2,
  inset: 0.6,
  lever: { drop: 2, reach: 0.8, stop: 0.5 },
  rim: 0.8,
  rimWidth: 0.5,
  axle: 0.8,
  seatBevel: 0.1,
  trail: 0.15,
};

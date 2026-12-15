import type { AutoMovieArchetypeSanitary } from "../../architecture/interior/AutoMovieArchetypeSanitary";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/**
 * Units of the recorded sanitary dimensions.
 */
export const fixtureDrawSanitary: Readonly<
  Record<
    AutoMovieArchetypeSanitary.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  rim: "m",
  basinDepth: "m",
  width: "m",
  depth: "m",
  length: "m",
  bowlWidth: "m",
  bowlDepth: "m",
  tapHeight: "m",
  tapReach: "m",
  tapOutlet: "m",
  seat: "m",
  seatDepth: "m",
  tankWidth: "m",
  tankDepth: "m",
  tankTop: "m",
  wellLength: "m",
  wellWidth: "m",
  waterDepth: "m",
  interior: "m",
  wallHeight: "m",
  threshold: "m",
  control: "m",
  mass: "kg",
};

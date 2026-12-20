import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * The wall geometry `AutoMovieHumanEmptyProbes` places its gap probes by: a
 * family's path, the walls two families face each other with, and the ring
 * phase spacing a gap must exceed.
 *
 * Walls are read on the families' original sections
 * (`AutoMovieHumanConicSection.chain` at the station, read along a ray by
 * `AutoMovieGeometryViewChain.radius`), never on a realized skin. Every point is
 * millimetres in the families' frame (forward +X, up +Y, left +Z). A probe
 * listing prepares each wall it reads from the family's declarations.
 */
/**
 * The facing walls of two sides at one station of the first.
 */
export interface IHumanProbeWallGap {
  /**
   * The signed distance from the first side's wall to the second's along the
   * line between their path points, mm; negative where they cross.
   */
  gap: number;

  /**
   * Twice the larger ring phase spacing of the two sides at their stations,
   * mm.
   */
  required: number;

  /**
   * The midpoint between the two wall points, mm.
   */
  middle: AutoMovieVector3Tuple;

  /**
   * The second side's station, mm.
   */
  other: number;
}

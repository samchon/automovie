import * as implementation from "../internal/leg/humanLegSampling";

/**
 * How finely the leg's sections are sampled, shared by every piece that reads
 * or writes a leg ring: the number of control points of a section, the
 * uniform phases of its rings and the samples of a neighbour's ring arc.
 */
export namespace AutoMovieHumanLegSampling {
  /** Control points of a leg section: the tube's eight sectors of 33 knot spans. */
  export const ORDER = implementation.ORDER;

  /** Uniform phases of a leg ring. */
  export const SAMPLES = implementation.SAMPLES;

  /** Samples of a neighbour's ring arc. */
  export const RING = implementation.RING;

  /** Uniform phases of the radial tables, radians, one per control point. */
  export const PHASES = implementation.PHASES;
}

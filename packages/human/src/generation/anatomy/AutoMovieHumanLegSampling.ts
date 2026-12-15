import { HUMAN_LEG_SAMPLING_ORDER } from "../../internal/leg/leg-sampling/HUMAN_LEG_SAMPLING_ORDER";
import { HUMAN_LEG_SAMPLING_PHASES } from "../../internal/leg/leg-sampling/HUMAN_LEG_SAMPLING_PHASES";
import { HUMAN_LEG_SAMPLING_RING } from "../../internal/leg/leg-sampling/HUMAN_LEG_SAMPLING_RING";
import { HUMAN_LEG_SAMPLING_SAMPLES } from "../../internal/leg/leg-sampling/HUMAN_LEG_SAMPLING_SAMPLES";

/**
 * How finely the leg's sections are sampled, shared by every piece that reads
 * or writes a leg ring: the number of control points of a section, the
 * uniform phases of its rings and the samples of a neighbour's ring arc.
 */
export namespace AutoMovieHumanLegSampling {
  /** Control points of a leg section: the tube's eight sectors of 33 knot spans. */
  export const ORDER = HUMAN_LEG_SAMPLING_ORDER;

  /** Uniform phases of a leg ring. */
  export const SAMPLES = HUMAN_LEG_SAMPLING_SAMPLES;

  /** Samples of a neighbour's ring arc. */
  export const RING = HUMAN_LEG_SAMPLING_RING;

  /** Uniform phases of the radial tables, radians, one per control point. */
  export const PHASES = HUMAN_LEG_SAMPLING_PHASES;
}

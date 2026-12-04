import type { ISingleAxleSupport } from "./ISingleAxleSupport";

/**
 * A single-axle tow over the trajectory's own ground. The body pitches about the
 * axle so the coupling stays on the hitch, and the coupling may trail behind
 * the axle for a tow in reverse.
 */
export interface ISingleAxleOptions {
  /** Names this mode; optional. */
  type?: "singleAxle";

  /** Not admitted: a single axle has no steering front axle. */
  front?: never;

  /** The declared axle. */
  support: ISingleAxleSupport;

  /** Not admitted in this mode; use `terrain` for authored ground. */
  ground?: never;
}

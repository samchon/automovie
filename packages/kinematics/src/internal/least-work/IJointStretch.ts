import type { ICubicEvidence } from "./ICubicEvidence";

/** A time in which some coordinates of a body each follow one cubic. */
export interface IJointStretch {
  /** Second at which it starts. */
  readonly start: number;

  /** Its length. */
  readonly seconds: number;

  /** A single coordinate shares its raw position extrema between the two bounds. */
  position?: ICubicEvidence;

  /** Four numbers for each coordinate, in the order in which they were asked. */
  readonly curves: readonly Float64Array[];
}

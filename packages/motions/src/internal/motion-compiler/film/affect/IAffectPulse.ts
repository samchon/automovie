import type { IAffectBone } from "./IAffectBone";
import type { IAffectKey } from "./IAffectKey";

/** One value over a display and the bones' angles it scales. */
export interface IAffectPulse {
  /** The bones and their angles at a value of 1. */
  readonly angles: readonly IAffectBone[];

  /** The value's keys, at rest at each. */
  readonly keys: readonly IAffectKey[];
}

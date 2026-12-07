import type { Angles } from "./Angles";

/** A fitted key of the published joint curves. */
export interface IStagedKey {
  time: number;
  stop: boolean;
  angles: Angles;
}

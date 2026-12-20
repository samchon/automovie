import type { IPinLeg } from "./IPinLeg";
import type { ReadContactHeight } from "./ReadContactHeight";

/** A leg's bound contact classifier on a fixed ground. */
export interface IStaticPinLeg extends IPinLeg {
  height: ReadContactHeight;
}

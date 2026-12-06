import type { Fit } from "./Fit";

/**
 * A digit's surface brought to a goal: one in free space, eased, or one held
 * on a bone.
 */
export interface ISurface {
  eased: Fit;
  held: Fit;
}

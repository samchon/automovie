import type { ISeparation } from "../shape-separation/ISeparation";

/** The gap between two surfaces, in a record that a caller uses again. */
export interface ISurfaceGap extends ISeparation {
  /**
   * Whether no shorter shift than the gap parts them. A gap above 0 is always the least, and so is
   * the depth of two convex solids. Below 0 for any other surfaces the shift does part them and no
   * turn near it is shorter, and a shorter one elsewhere is not ruled out.
   */
  least: boolean;
  /** Metres by which the gap may be off because a bent ground is drawn in triangles. */
  spread: number;
}

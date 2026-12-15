import type {
  IAutoMovieHumanArmRootArc,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { humanTrunkRingControls } from "../../../internal/trunk/trunk-ring/humanTrunkRingControls";
import { humanTrunkRingSpeeds } from "../../../internal/trunk/trunk-ring/humanTrunkRingSpeeds";

/**
 * One trunk section as a chain ring: the seven guides of the canonical left
 * side, the six sectors between them (`AutoMovieHumanTrunkGuides`) and the
 * right side's reflections, assembled by `AutoMovieHumanTrunkAssembly`.
 *
 * A guide's speed is the mean of its two sectors' arclength rates (the
 * quadrant's own length between the guides over their phase span), so the
 * sectors and the guide's control points run at one speed through each guide.
 */
export namespace AutoMovieHumanTrunkRing {
  /**
   * The speed of every guide of the left side, mm per radian.
   *
   * @param s The section.
   * @param arc The arm's arc, which replaces the two flank sectors; absent, the torso's own flanks.
   * @returns One speed per guide, midline to midline.
   */
  export function speeds(
    s: IAutoMovieHumanTrunkSection,
    arc?: IAutoMovieHumanArmRootArc,
  ): number[] {
    return humanTrunkRingSpeeds(s, arc);
  }

  /**
   * The section's controls, `[x_0 .. x_255, z_0 .. z_255]`.
   *
   * @param s The section's measures; with an arc, its anterior and posterior shares are the arc's.
   * @param arc The arm's arc, which replaces the anterior, lateral and posterior guides and the two flank sectors between them.
   * @returns The 256-control section.
   */
  export function controls(
    s: IAutoMovieHumanTrunkSection,
    arc?: IAutoMovieHumanArmRootArc,
  ): number[] {
    return humanTrunkRingControls(s, arc);
  }
}

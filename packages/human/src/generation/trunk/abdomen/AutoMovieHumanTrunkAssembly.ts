import type { IAutoMovieHumanTrunkAssembly } from "@automovie/interface";

import { humanTrunkAssemblyControls } from "../../../internal/trunk/trunk-assembly/humanTrunkAssemblyControls";

/**
 * One ring from the left side's guides and sectors: the right side is the
 * left reflected (rule J6), and the whole is written into the 256 controls of
 * one periodic cubic B-spline section by the shared knot rule (J2), so every
 * guide owns its point, tangent and curvature and every consumer reads an
 * ordinary chain section.
 *
 * The left side runs from the front midline (the first guide) to the back
 * midline (the last); the right side's guides stand at `256 - knot` and its
 * sectors are the left's evaluated at `2 pi - t`, mirrored. The two midline
 * guides are their own mirror and appear once.
 */
export namespace AutoMovieHumanTrunkAssembly {
  /**
   * The ring's controls, `[x_0 .. x_255, z_0 .. z_255]`.
   *
   * @param guides The left side's guides in rising knot order, midline to midline.
   * @param sectors The left side's sectors: sector j lies between guide j and guide j + 1.
   * @returns The section's coefficients in the chain's spline layout.
   */
  export function controls(
    guides: readonly IAutoMovieHumanTrunkAssembly.IGuide[],
    sectors: readonly IAutoMovieHumanTrunkAssembly.Sector[],
  ): number[] {
    return humanTrunkAssemblyControls(guides, sectors);
  }
}

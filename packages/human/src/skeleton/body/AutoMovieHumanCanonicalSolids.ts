import type { IAutoMovieHumanCanonicalSolids } from "@automovie/interface";

import { humanCanonicalSolidsBuild } from "../../internal/canonical-body/canonical-solids/humanCanonicalSolidsBuild";

/**
 * Build the stock polygon body's convex collision pieces from its drawing rings
 * at the canonical T-pose. The shared ring resolver receives the joints in
 * Human axes. The points return to canonical axes before their hulls and mass
 * properties are calculated.
 *
 * A run of rings stays together while its points and edge midpoints satisfy the
 * hull's surface tolerance. Runs that fail the test split at a shared ring. The
 * closing pole has one point. The physical profile builds hand phalanx capsules
 * separately for the closed-form grasp solver.
 */
export namespace AutoMovieHumanCanonicalSolids {
  /**
   * Build the convex collision pieces for the stock ring modules in module
   * order. A piece keeps the module's rig carrier and an ordered suffix when
   * its module splits. Centres and centroid-relative points use the canonical
   * axes. Volumes and unit-mass principal moments are in cubic metres and
   * square metres, respectively.
   *
   * @param joints Rest joints keyed by Human joint id and iterated parent
   *   before child, with centres, tip coordinates, radii and supplied foot
   *   heel-plane points in canonical metres.
   * @returns The ring-derived hulls and their mass properties. The profile
   *   supplies the separate hand capsule shapes.
   */
  export function build(
    joints: ReadonlyMap<string, IAutoMovieHumanCanonicalSolids.IJoint>,
  ): IAutoMovieHumanCanonicalSolids.ISolid[] {
    return humanCanonicalSolidsBuild(joints);
  }
}

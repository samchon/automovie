import type { IAutoMovieConstructionPortLoop, IAutoMovieHumanF1 } from "@automovie/interface";

import { humanF1Assemble } from "./humanF1Assemble";

/**
 * The armscye's port on the trunk's chart.
 *
 * The armscye is the armpit's sagittal plane: the trunk owns the skin medial
 * of it and the arm the skin lateral of it, the shoulder's cap included. The
 * arm's path leaves the trunk square to that plane, so the ring the band
 * lands on lies beside the plane. The port is that ring's own outline as the
 * trunk's chart sees it, each point's height above the axis's foot and its
 * phase about the axis, pushed out from the outline's centre by the margin so
 * the loop stands on the trunk's own skin round the ring. The loop is written
 * as the ellipse on the outline's half extents with a share per column. An
 * ellipse alone stood up to 29 mm from the ring under the armpit, where the
 * ring's lower edge runs aslant, and the band there reached the arm against
 * the arm's own direction.
 *
 * The ring, the armpit's crease and the axis's foot are read in the trunk's
 * chart at the pose (`trunkChart`), heights as stations along the trunk's
 * path, so the loop follows a posed arm.
 *
 * @param side +1 for the +Z side, -1 for its twin.
 * @param placed The figure's families at a pose; absent, the reference pose.
 */
export function humanF1Armscye(
  side: 1 | -1,
  placed: IAutoMovieHumanF1.IAssembly = humanF1Assemble(),
): IAutoMovieConstructionPortLoop {
  return side > 0 ? placed.roots.arm[0] : placed.roots.arm[1];
}

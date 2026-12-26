import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import { prepareHumanLidMarginMatcher } from "./prepareHumanLidMarginMatcher";

/**
 * What the margins of two lids still lack to meet at the end of a blink.
 *
 * A lid is as thick as its margin is wide. Where only the back edges meet, the
 * margins stay open before them: the front edges run past the back ones at both
 * corners, where the skin next to a fixed corner hardly moves. So every point of
 * a margin meets the point of the other lid that lies at the same share of the
 * lid's length and of the margin's width. Both take the place between them that
 * the upper lid's share of the blink gives, at their mean clearance. The skin
 * before the front edge goes with it less and less, so that the edge stays smooth.
 *
 * The drawn lids are one ring round the opening whose chart tells those shares
 * (`HUMAN_LID_RING`). A point whose partner is cut away by the pocket takes the
 * nearest one that is left.
 *
 * @param mesh Rest skin and material charts.
 * @param triangles Triangles round the eyes, as vertex indices.
 * @param points The skin's samples about this eye by vertex. Others are not paired.
 * @param closed Where the blink brings each sample, in eye-centred head axes, metres.
 * @param radius The globe's radius along a direction from its centre, metres.
 * @param blink Fraction of the opening travelled by the upper lid.
 * @returns Shifts of the closed samples, metres. None without drawn lids.
 */
export function meetHumanLidMargins(
  mesh: Pick<IAutoMovieConstructionRealization.IMesh, "coordinates" | "owners">,
  triangles: readonly number[],
  points: ReadonlyMap<number, IHumanLidPoint>,
  closed: ReadonlyMap<number, AutoMovieVector3Tuple>,
  radius: (x: number, y: number, z: number) => number,
  blink: number,
): Map<number, AutoMovieVector3Tuple> {
  return prepareHumanLidMarginMatcher(mesh, triangles, points)(
    points,
    closed,
    radius,
    blink,
  );
}

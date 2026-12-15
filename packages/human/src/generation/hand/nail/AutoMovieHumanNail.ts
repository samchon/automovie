import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanNail,
} from "@automovie/interface";

import { humanNailCreate } from "../../../internal/digit/nail/humanNailCreate";
import { humanNailOwns } from "../../../internal/digit/nail/humanNailOwns";
import { humanNailSink } from "../../../internal/digit/nail/humanNailSink";
import { humanNailStep } from "../../../internal/digit/nail/humanNailStep";
import type { IHumanNailSolverParams } from "../../../internal/limbs/nails/IHumanNailSolverParams";

/**
 * A nail on a digit's distal segment: one law for every finger and toe.
 *
 * The nail is a feature of the digit's own skin: a relief of the digit's family
 * (`INail.bed`) that takes the skin inside the nail's outline onto the plate's
 * upper face, with the folds' walls outside the outline, and a second relief
 * (`INail.strip`) that draws the free edge's step for a close-up. The whole
 * distal segment's skin follows one bone, so the nail rides it; a material
 * finds its region by `owns`. The plate is also returned as a conic family of
 * its own (`INail.plate`), a straight body with these sections which nothing
 * joins: a join cannot serve a part whose closed end lies on its own join
 * loop.
 *
 * Inputs are the distal segment's frame (the last joint's centre, the distal
 * and the dorsal direction), the digit's own skin as its family lofts it, and
 * published proportions (`IProportions`). Nothing is read from a reference body
 * and nothing is stored per digit.
 *
 * The construction, in order:
 *
 * 1. The digit's breadth `B` across the last joint and its length `T` from that
 *    joint to the tip are read on the skin.
 * 2. The plate's width is `W = width B` and its length from the proximal fold to
 *    the tip `W / aspect`, so the proximal fold stands at `x_f = T - W /
 *    aspect` along the distal direction.
 * 3. The nail's own frame, from the skin over the whole bed: its long axis is the
 *    straight line through the middles of the skin's breadth, its roll levels
 *    the skin's two edges on the mean, and its pitch is the taut line over the
 *    dorsal skin from the fold.
 * 4. The free edge's apex stands on the middle line where a straight edge laid
 *    from the fold, one `fold` under the skin there, stands one `thickness`
 *    over the skin. The crown runs between those two places with the bed's own
 *    lengthwise arch over that chord.
 * 5. Every section across is a conic through its crown and its two edges. At the
 *    fold and at the free edge the edges stand under the crown by what the
 *    skin's edges stand under the skin's crown there; midway they stand under
 *    it by the published circle's sagitta; the difference runs out to both
 *    ends. A digit with no published radius is its bed's arc all along.
 * 6. The outline is the two edges, which keep the plate's share of the digit's
 *    breadth, the proximal fold's half ellipse, and the free edge, which is the
 *    tip's own plan contour moved back by the apex's distance from the tip.
 * 7. The bed takes the skin inside the outline onto the plate's upper face.
 *    Outside the outline the fold's wall rises from the plate's edge to the
 *    skin: beside the plate over the room the digit has there, behind it over
 *    two ramps. At the free edge the plate comes down to the skin inside the
 *    outline, as a slope in the bed and as a step one thickness long in the
 *    strip.
 */
export namespace AutoMovieHumanNail {
  /**
   * Whether a point of the digit's skin belongs to the nail: inside the plate's
   * outline in the nail's plan and on the plate's side of the digit. The nail
   * is a relief of the digit's own face and owns no vertex of the mesh, so a
   * material finds its region by this.
   *
   * The outline is the one the bed is made from: the two edges, the proximal
   * half ellipse and the free edge. A point of the digit's underside lies
   * inside that plan as well, so the point must also stand over the plate's
   * back.
   *
   * @param nail The nail.
   * @param point A point in the figure's frame, mm.
   */
  export function owns(
    nail: IAutoMovieHumanNail.INail,
    point: Readonly<AutoMovieVector3Tuple>,
  ): boolean {
    return humanNailOwns(nail, point);
  }

  /**
   * How far the conic from a level crown to an upright side extreme has fallen
   * a distance from the median line. The conic is the rational quadratic on the
   * crown `(0, 0)`, the corner `(side, 0)` and the side extreme `(side, drop)`
   * with the middle weight `w`: at parameter `t` it stands `side (2 w t (1 - t)
   * + t^2) / D` from the median line and `drop t^2 / D` under the crown, `D =
   * (1 - t)^2 + 2 w t (1 - t) + t^2`.
   */
  export function sink(
    side: number,
    drop: number,
    w: number,
    z: number,
  ): number {
    return humanNailSink(side, drop, w, z);
  }

  /** The quintic step from 0 at 0 to 1 at 1, C2 at both ends. */
  export function step(t: number): number {
    return humanNailStep(t);
  }

  /**
   * One digit's nail.
   *
   * @param name The plate's chain name.
   * @param bed The bed's relief name.
   * @param segment The distal segment's frame.
   * @param skin The digit's own skin.
   * @param proportions The digit's row.
   * @param margin How far the plate's side extreme stands outside its edge,
   *   under the lateral fold, mm: room for the merge's rail.
   * @param spread How far a digit's nail may turn about its long axis from its
   *   segment's frame, rad: the spread of the prior the skin's levelling is
   *   weighed against.
   */
  export function create(
    name: string,
    bed: string,
    segment: IAutoMovieHumanNail.IFrame,
    skin: IAutoMovieHumanNail.ISkin,
    proportions: IAutoMovieHumanNail.IProportions,
    margin: number,
    spread: number,
    solver?: IHumanNailSolverParams,
  ): IAutoMovieHumanNail.INail {
    return humanNailCreate(
      name,
      bed,
      segment,
      skin,
      proportions,
      margin,
      spread,
      solver,
    );
  }
}

import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieLoftRelief,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_F1_BREAST_PROJECTION_MARGIN } from "../internal/chest/f1-breast-projection/HUMAN_F1_BREAST_PROJECTION_MARGIN";
import { humanF1BreastProjectionAttachment } from "../internal/chest/f1-breast-projection/humanF1BreastProjectionAttachment";
import { humanF1BreastProjectionPlace } from "../internal/chest/f1-breast-projection/humanF1BreastProjectionPlace";
import { humanF1BreastProjectionPrepare } from "../internal/chest/f1-breast-projection/humanF1BreastProjectionPrepare";
import { humanF1BreastProjectionReliefs } from "../internal/chest/f1-breast-projection/humanF1BreastProjectionReliefs";
import { humanF1BreastProjectionShift } from "../internal/chest/f1-breast-projection/humanF1BreastProjectionShift";

/**
 * How the breast's projection
 * (`IAutoMovieHumanF1NativeLaw.IFields.breastProjection`) enters f1: as one
 * axial scale of the whole mound about the chest wall, `p -> p + (lambda - 1)
 * h(p) a`, with `a` the breast's path direction, `h` a point's height along
 * it over the chest wall's foot, and `lambda` the projection's ratio to f1's.
 *
 * F1's mound is drawn by two owners: the breast's family from its port loop
 * outward, and the trunk's wall round the loop, whose tape hull carries the
 * mound's upper pole and flanks up to the loop. A projection that scaled the
 * breast's family alone stood its foot off the wall it leaves: at 1.3 times, a
 * disc's rim round the upper pole and a crease down its side. So both owners
 * take the same scale. The breast's family takes it as its path's axial scale
 * about the chest wall's foot (`AutoMovieHumanNativeProjectionPath`, its
 * `origin`). The trunk takes it as a relief along `a` of height `(lambda - 1) w
 * h` (`reliefs`), where `w` is 1 on and inside the port loop and falls to 0 by
 * the quintic smoothstep over `MARGIN` of the loop's own radius outside it. At
 * the loop both owners move every point alike, so the band between them is laid
 * between surfaces that moved together.
 *
 * The chest wall's foot is the loop's point lowest along `a`, so `h` is
 * nonnegative on the loop. A scale keeps the base where the chest sets it and
 * changes the depth: breast width follows the under-bust girth and depth
 * follows the cup (Zheng, Yu and Fan 2010, read in full;
 * `AutoMovieHumanMoundLaw`). An affine scale keeps the sign of every curvature
 * along `a`, so the mound's convex and concave runs stay as f1 drew them. The
 * plane through the foot square to `a` stands for the bare chest wall. The wall
 * is curved, so a point inside the loop moves a few millimetres more than over
 * a curved wall would give, smoothly. Provisional, for the cross-person
 * campaign (#3205).
 */
export namespace AutoMovieHumanF1BreastProjection {
  /**
   * How far outside the port loop the trunk's move fades, as a share of the
   * loop's own radius at each clock: 28 mm along the station.
   */
  export const MARGIN = HUMAN_F1_BREAST_PROJECTION_MARGIN;

  /**
   * One side's unit field: the relief at `lambda - 1 = 1`, in f1's frame, and
   * the path station of the chest wall's foot.
   */
  export interface IPrepared {
    /**
     * The breast path's station of the chest wall's foot, mm from its first
     * centre: the projection's scale origin.
     */
    origin: number;

    /**
     * The height over the foot of the loop's first column, the breast root's
     * anchor, mm. The root law moves the breast by the trunk's move at its
     * anchor (`AutoMovieHumanF1NativeRootLaw.prepare`), which holds the
     * relief's `(lambda - 1) anchor` along `a`; the breast's own scale takes it
     * back out (`shift`), or the breast is carried by the mound's scale twice.
     */
    anchor: number;

    /**
     * The trunk's reliefs at a unit change, the +Z side's and its mirror's,
     * with f1's directions.
     */
    nets: IAutoMovieLoftRelief[];
  }

  /**
   * Read the chest wall's foot and the trunk's unit field once from f1's
   * original sources.
   *
   * @param original F1's reference assembly.
   * @param originals F1's original native sources, by family name.
   * @returns The prepared origin and unit nets.
   */
  export function prepare(
    original: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
  ): IPrepared {
    return humanF1BreastProjectionPrepare(original, originals);
  }

  /**
   * The trunk's reliefs at a person's projection.
   *
   * @param prepared The unit field.
   * @param lambda The projection's ratio to f1's.
   * @param axis The breast's path direction at the person, +Z side; the
   *   mirror's is its reflection.
   * @returns The two reliefs, or none at f1's projection.
   */
  export function reliefs(
    prepared: IPrepared,
    lambda: number,
    axis: AutoMovieVector3Tuple,
  ): IAutoMovieLoftRelief[] {
    return humanF1BreastProjectionReliefs(prepared, lambda, axis);
  }

  /** The source changes that keep the mammary attachment on the chest wall. */
  export interface IAttachmentPlan {
    /** Advance at the receiving rail along the unchanged mound course, mm. */
    advance: number;
    /** Bilateral wall controls on the current host chart. */
    wall: IAutoMovieLoftRelief[];
  }

  /** Read the actual chord changes and distribute them across the two owners. */
  export function attachment(
    original: IAttachment,
    current: IAttachment,
    underbust: number,
  ): IAttachmentPlan {
    return humanF1BreastProjectionAttachment(original, current, underbust);
  }

  /** Carry the native mound, including its sampled and reflected sources. */
  export function place(
    family: IAutoMovieHumanConicLoft.IFamily,
    rail: number,
    advance: number,
  ): IAutoMovieHumanConicLoft.IFamily {
    return humanF1BreastProjectionPlace(family, rail, advance);
  }

  /** The measured chest and mound sources at one mammary port. */
  export interface IAttachment {
    /** Actual conic source of the chest. */
    trunk: IAutoMovieViewPart;
    /** Actual conic source of the left mound. */
    breast: IAutoMovieViewPart;
    /** Host loop in the trunk's station and phase chart. */
    loop: IAutoMovieConstructionPortLoop;
    /** Distance from the breast's first station to its rail, millimetres. */
    rail: number;
  }

  /**
   * The world shift the breast's own scale takes, so the root law's move at its
   * anchor does not carry the trunk's relief a second time.
   *
   * @param prepared The unit field.
   * @param lambda The projection's ratio to f1's.
   * @param axis The breast's path direction at the person.
   * @returns The shift, mm; zero at f1's projection.
   */
  export function shift(
    prepared: IPrepared,
    lambda: number,
    axis: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanF1BreastProjectionShift(prepared, lambda, axis);
  }
}

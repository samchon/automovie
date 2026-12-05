import type {
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanTrunkSectionFamily,
  IAutoMovieHumanTrunkViewPart,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";

import { HUMAN_TRUNK_VIEW_PART_GAP } from "../internal/trunk/trunk-view-part/HUMAN_TRUNK_VIEW_PART_GAP";
import { HUMAN_TRUNK_VIEW_PART_NAME } from "../internal/trunk/trunk-view-part/HUMAN_TRUNK_VIEW_PART_NAME";
import { HUMAN_TRUNK_VIEW_PART_ORDER } from "../internal/trunk/trunk-view-part/HUMAN_TRUNK_VIEW_PART_ORDER";
import { HUMAN_TRUNK_VIEW_PART_SAMPLES } from "../internal/trunk/trunk-view-part/HUMAN_TRUNK_VIEW_PART_SAMPLES";
import { humanTrunkViewPartCreate } from "../internal/trunk/trunk-view-part/humanTrunkViewPartCreate";
import { humanTrunkViewPartDefine } from "../internal/trunk/trunk-view-part/humanTrunkViewPartDefine";

/**
 * The trunk base as a part lofted from its own views (campaign #3044,
 * construction step 1; #3047): the chain `trunk` from the perineum's pole to
 * the neck, every station a level section that touches
 * the box of the front view's half breadth and the side view's two profiles.
 *
 * Views to the kernel's chart. The planes are level. TrunkAxis adds the
 * actual back and AP radius in their common root/angle source parameter,
 * retaining both jets at their combined knots; world Y stays physical height.
 * `u` forward and `v` left, so the kernel's `front` pair (the extremes along
 * `u`) is the anatomical side view and its `side` pair (along `v`) the
 * anatomical front view. Every edge is given relative to the axis's origin,
 * the mid-depth `c = (front + back) / 2` at each named site: its profiles become
 * `+-(front - back) / 2`, and the lateral outline `+-half`, the right side the
 * left's reflection (J6). At the perineum all four meet and the chain closes
 * there by its pole.
 *
 * Fullness and stations follow `AutoMovieHumanSiteViewPart`: a tape's site
 * solves its common conic shoulder on its own box, so every trunk tape reads
 * back at its site; an untaped site keeps its sourced shoulder. The box is
 * symmetric along `u` about the mid-depth, so one common shoulder serves the
 * four quarters with no departure until a sourced law of the front and back
 * quarters lands. The head supplies the same upper scalar-support datum as
 * before, preserving the original angle parameter and lower polynomials.
 * A shared neck ends the actual part at its regular connection: the support
 * above that end is not a lofted cap. Signed scalar hull ranges retain the
 * original noncrossing support span. Its upper support tangent is the secant from
 * the last neck radius to the pole in the shared angle parameter, with zero
 * second parameter derivative. It is nonzero; a range filter must not flatten
 * a wrong-way pole tangent to zero. Physical station derivatives remain
 * singular there, and this source condition is not a final-surface G2 proof.
 */
export namespace AutoMovieHumanTrunkViewPart {
  /** The trunk's chain name. */
  export const NAME = HUMAN_TRUNK_VIEW_PART_NAME;

  /** Control points of every section: 256, the trunk's density (`generalization.md`, Trunk), a multiple of 4 so each guide stands on a knot. */
  export const ORDER = HUMAN_TRUNK_VIEW_PART_ORDER;

  /** Uniform phases of the chain's rings: two per control point. */
  export const SAMPLES = HUMAN_TRUNK_VIEW_PART_SAMPLES;

  /** Maximum distance between layers in millimetres, from the shared trunk row rule. */
  export const GAP = HUMAN_TRUNK_VIEW_PART_GAP;

  /**
   * Build the trunk base from its views.
   *
   * @param views The perineum and the sites' knots.
   * @param top Optional upper source support. A shared neck restricts the actual part to its regular end; standalone callers can explicitly retain the closure.
   * @returns The part, its loft and the diagnostics; generation keeps going on a null loft, whose diagnostics say why.
   *
   * @evidence contracts/common.md#principled-implementation Named values and the derived pole/axis remain fixed. Signed scalar hulls author noncrossing closed-span edges; the top secant and zero second derivative are normalized angle jets, not finite physical-station jets. This supplies an internal cap without certifying final-surface G2.
   * @evidence contracts/common.md#clear-and-simple-design Converts the trunk's anatomical view record into the shared body view builder; the optional pole is an internal closure point owned by the head/trunk connection.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts The pole has no person selector or fitted position; its caller derives it from the neck section and the head's defining axis. Malformed sites and a closure outside its station order produce diagnostics.
   * @evidence contracts/common.md#meaningful-documentation States the anatomical/chart mapping, source of the hidden pole, standalone open-end behavior and failure publication.
   * @evidence contracts/performance.md#efficient-algorithms Converts n named sites and m retained back rows into shared scalar declarations. TrunkAxis prepares and combines their common partition with O((n+m) squared) small-list identity scans; the shared operator owns loft generation and sampling cost.
   * @evidence contracts/performance.md#reuse-equivalent-work The same converted view record is the operator input and the tree input through SiteViewPart, so no second geometric definition owns the cap.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The returned view and loft belong to this call's result; the conversion retains no cache or host resource.
   */
  export function create(
    views: IAutoMovieHumanTrunkViews,
    top?: IAutoMovieHumanTrunkViewPart.ITop,
  ): IAutoMovieHumanSourceRealization {
    return humanTrunkViewPartCreate(views, top);
  }

  /** Prepare the identical original outlines, fullness, canonical neck and axis before raw lofting. */
  export function define(
    views: IAutoMovieHumanTrunkViews,
    top?: IAutoMovieHumanTrunkViewPart.ITop,
    sections: ReadonlyMap<
      string,
      IAutoMovieHumanTrunkSectionFamily.IPlane
    > | undefined = undefined,
  ): IAutoMovieHumanSourceDefinition {
    return humanTrunkViewPartDefine(views, top, sections);
  }
}

import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
  IAutoMovieViewAxis,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNativeControlLawOutline } from "../internal/calibration/native-control-law/humanNativeControlLawOutline";
import { humanNativeControlLawRoot } from "../internal/calibration/native-control-law/humanNativeControlLawRoot";
import { humanNativeControlLawSection } from "../internal/calibration/native-control-law/humanNativeControlLawSection";
import { humanNativeControlLawSkinPath } from "../internal/calibration/native-control-law/humanNativeControlLawSkinPath";

/** Native control operations in physical millimetres, before any loft. */
export namespace AutoMovieHumanNativeControlLaw {
  /**
   * Distinct exact contracts: one whole polynomial interval or one complete boundary jet.
   *
   * @evidence contracts/development/design.md#principled-representation A closed discriminator separates whole-function preservation from a single native junction; physical station values are millimetres.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Both arms are consumed by current head/curved-rail interval and breast/leg junction owners.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts A junction never certifies its adjacent interval; nonlinear parameter changes cannot silently weaken the interval arm.
   * @evidence contracts/development/common.md#meaningful-documentation Names the two derivative/domain promises and physical units.
   */
  export type IProtection = IIntervalProtection | IJunctionProtection;

  /** Preserve one whole polynomial interval. */
  export interface IIntervalProtection {
    /** Discriminates a whole interval. */
    type: "interval";

    /** The interval's first and last stations, mm. */
    domain: readonly [number, number];
  }

  /** Preserve one complete boundary jet. */
  export interface IJunctionProtection {
    /** Discriminates a junction. */
    type: "junction";

    /** The junction's station, mm. */
    station: number;
  }

  /**
   * Transform a complete planar original by positive directional scale and centre translation.
   *
   * @evidence contracts/development/implementation.md#principled-implementation A diagonal affine map carries every conic point and tangent while retaining its dimensionless shoulder; inputs share one physical section plane.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One point/tangent pass owns the whole conic rather than four extremes.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Source curves are transformed before realization; the increment form and identity branch preserve zero change without distant-centre cancellation.
   * @evidence contracts/development/common.md#meaningful-documentation Names the plane, units, complete controls and positive-scale premise.
   * @evidence contracts/development/implementation.md#efficient-algorithms Linear time and storage in the control count.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work An identity request borrows the whole original, including shoulders, guides and tangent owners.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returned controls belong to the invocation with no retained cache.
   */
  export function section(
    original: IAutoMovieHumanConicSection.IChain,
    centre: AutoMovieVector2Tuple,
    delta: AutoMovieVector2Tuple,
    scale: AutoMovieVector2Tuple,
  ): IAutoMovieHumanConicSection.IChain {
    return humanNativeControlLawSection(original, centre, delta, scale);
  }

  /**
   * Generate a skin-owned proximal path and its C2 handoff to the independent bone path.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The endpoint-flat quintic chooses skin through rail and bone past release; analytic product rules supply physical2. The two sources must declare the same oriented section planes; other plane rotations are refused rather than linearly blending a nonorthonormal basis.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One weight reader serves at and jet; existing AxisJet.parameter converts the resulting physical jet.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Inputs are original axis definitions, not completed child curves, projected extremes or a final mesh; missing physical2 stays null and incompatible section bases are refused.
   * @evidence contracts/development/common.md#meaningful-documentation Names physical mm, the root/rail/release ordering and the parallel-plane scope.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant arithmetic per axis read and one bounded closure at creation.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Identical skin/bone owners return that exact axis; otherwise both readers are borrowed.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The caller owns the weight/axis closure and its two borrowed definitions, without a global cache.
   */
  export function root(
    skin: IAutoMovieViewAxis.IAxis,
    bone: IAutoMovieViewAxis.IAxis,
    rail: number,
    release: number,
  ): IAutoMovieViewAxis.IAxis {
    return humanNativeControlLawRoot(skin, bone, rail, release);
  }

  /**
   * A skin-owned attachment's entire path follows its resolved skin datum.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Mammary/nasal source paths have no independent distal bone support; borrowing the whole skin-defined axis carries their tip and complete plane2 with that root.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure The same explicit source policy is consumed by the real field law and its translated-root/free-path scenario.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No hidden bone handoff pins a free mound tip or compensates its source later.
   * @evidence contracts/development/common.md#meaningful-documentation Distinguishes a skin-owned path from the independent bony limb handoff.
   * @evidence contracts/development/implementation.md#efficient-algorithms Constant work with no allocation.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Borrows the exact resolved skin path and its actual derivatives.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The caller owns the borrowed path lifetime; no extra state is retained.
   */
  export function skinPath(
    skin: IAutoMovieViewAxis.IAxis,
  ): IAutoMovieViewAxis.IAxis {
    return humanNativeControlLawSkinPath(skin);
  }

  /**
   * Preserve an original scalar interval through native shared-jet quintic interpolation, or bind a junction.
   *
   * A junction is a binding, never an overwrite: the original's value and station 2-jet at its station must equal the changed source's
   * within {@link JUNCTION_AGREEMENT} of the outline's extent, or it is refused with both readings. An admitted junction then holds the
   * original's reading at its knot, which that tolerance keeps from bending the wall. A junction written over a disagreeing changed
   * source spans only the gap to the nearest changed knot, so a step of δ there makes a second derivative of about 5.8 δ / gap²:
   * 0.9 mm across f1's 1 mm source stations made a -3.5 /mm ridge at the bust site. An interval's two ends are not checked this way.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Retains every original knot in the protected interval and its actual parameter2, transferred analytically into the changed source parameter and normalized by its new whole span. Shared endpoint jets preserve the original cubic spans and C2 joins. A junction compares the two sources' value and station jets at its station (transferred parameter jets at a singular endpoint) and refuses a disagreement instead of writing it.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Original and changed sources are admitted once; one sorted union supplies every explicit native knot jet.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Reads original scalar functions rather than a loft, refuses unavailable parameter transfer and retains source pole/parameter ownership.
   * @evidence contracts/development/common.md#meaningful-documentation Distinguishes actual source interpolation from held knot values.
   * @evidence contracts/development/implementation.md#efficient-algorithms O(n log n) union ordering plus native O(n) preparation and O(log n) scalar reads; storage is O(n).
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Identical source identity is borrowed only after request/domain admission and actual native parameter/pole-binding equivalence; a different valid junction binding uses the same analytic transfer.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources No source or evaluator is retained beyond the caller-owned result.
   */
  export function outline(
    original: IAutoMovieViewPart.IOutline,
    changed: IAutoMovieViewPart.IOutline,
    request: IProtection,
    originalEnds: IAutoMovieViewOutline.IEnds | undefined = undefined,
    changedEnds?: IAutoMovieViewOutline.IEnds,
  ): IAutoMovieViewPart.IOutline {
    return humanNativeControlLawOutline(
      original,
      changed,
      request,
      originalEnds,
      changedEnds,
    );
  }
}

import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicSectionAlong } from "../internal/conic/conic-section/humanConicSectionAlong";
import { humanConicSectionBilateral } from "../internal/conic/conic-section/humanConicSectionBilateral";
import { humanConicSectionChain } from "../internal/conic/conic-section/humanConicSectionChain";
import { humanConicSectionClamp } from "../internal/conic/conic-section/humanConicSectionClamp";
import { humanConicSectionContinuous } from "../internal/conic/conic-section/humanConicSectionContinuous";
import { humanConicSectionConvert } from "../internal/conic/conic-section/humanConicSectionConvert";
import { humanConicSectionDependents } from "../internal/conic/conic-section/humanConicSectionDependents";
import { humanConicSectionFeatured } from "../internal/conic/conic-section/humanConicSectionFeatured";
import { humanConicSectionFrame } from "../internal/conic/conic-section/humanConicSectionFrame";
import { humanConicSectionInflected } from "../internal/conic/conic-section/humanConicSectionInflected";
import { humanConicSectionLeastOf } from "../internal/conic/conic-section/humanConicSectionLeastOf";
import { humanConicSectionLens } from "../internal/conic/conic-section/humanConicSectionLens";
import { humanConicSectionLimb } from "../internal/conic/conic-section/humanConicSectionLimb";
import { humanConicSectionMatchShoulders } from "../internal/conic/conic-section/humanConicSectionMatchShoulders";
import { humanConicSectionMeet } from "../internal/conic/conic-section/humanConicSectionMeet";
import { humanConicSectionNeighbours } from "../internal/conic/conic-section/humanConicSectionNeighbours";
import { humanConicSectionOffsets } from "../internal/conic/conic-section/humanConicSectionOffsets";
import { humanConicSectionPlace } from "../internal/conic/conic-section/humanConicSectionPlace";
import { humanConicSectionPrepare } from "../internal/conic/conic-section/humanConicSectionPrepare";
import { humanConicSectionResolve } from "../internal/conic/conic-section/humanConicSectionResolve";
import { humanConicSectionShoulder } from "../internal/conic/conic-section/humanConicSectionShoulder";
import { humanConicSectionUnits } from "../internal/conic/conic-section/humanConicSectionUnits";
import { humanConicSectionUnplace } from "../internal/conic/conic-section/humanConicSectionUnplace";

/**
 * Builds a closed conic section from fields packed in anchor order.
 *
 * Extreme anchors `u` and `v` run parallel to the other chart axis.
 * Median anchors `m` use the conic triangle of the nearest lower-level anchors.
 * Inflections `i` store a chord fraction and tangent turn between parallel
 * tangents.
 * Feature anchors `f` share a chord framed by the extremes around their run.
 * Each stores a fraction of the remaining chord, outward offset in millimetres
 * and tangent turn in radians.
 *
 * Shoulders follow all anchor fields, one per arc. Mirror layouts list `v >= 0`
 * and reflect it. Shares stay within `[EDGE, 1 - EDGE]`. Shoulders also
 * stay at or below `FAIR`.
 */
export namespace AutoMovieHumanConicSection {
  /** The limb layout: four extremes, each quarter halved `depth` times by nested medians (4, 8 or 16 conics). */
  export function limb(depth: number): IAutoMovieHumanConicSection.ILayout {
    return humanConicSectionLimb(depth);
  }

  /**
   * Builds a thin section with its length along `v`.
   *
   * Face extremes lie on `v = 0`. End extremes are free.
   * Nested medians halve each quarter `depth` times.
   */
  export function lens(depth: number): IAutoMovieHumanConicSection.ILayout {
    return humanConicSectionLens(depth);
  }

  /**
   * Builds a section symmetric about `v = 0`.
   *
   * The half has two median-line extremes and one side extreme.
   * Nested medians halve each arc `depth` times before reflection.
   */
  export function bilateral(
    depth: number,
  ): IAutoMovieHumanConicSection.ILayout {
    return humanConicSectionBilateral(depth);
  }

  /**
   * Adds an `[i, m, i]` groove after each selected limb anchor.
   *
   * Use each anchor index at most once. On `limb(1)`, anchors 0 and 4 admit
   * groove seeds. The groove median has a level one higher than its inflections.
   *
   * @param depth The limb's median depth.
   * @param after Indices into `limb(depth).anchors` after which a groove stands, each at most once.
   */
  export function inflected(
    depth: number,
    after: readonly number[],
  ): IAutoMovieHumanConicSection.ILayout {
    return humanConicSectionInflected(depth, after);
  }

  /**
   * Inserts feature runs after their assigned base anchors.
   *
   * List existing median indices in `freed` to preserve their positions and
   * tangents as features. An inserted neighbor otherwise changes a median's
   * control triangle. Use `convert` to preserve the stored curve exactly.
   *
   * @param base The layout the features go into.
   * @param runs After which anchor of `base` each run of feature anchors stands.
   * @param freed Indices in `base` of median anchors (`m`) turned into feature anchors.
   */
  export function featured(
    base: IAutoMovieHumanConicSection.ILayout,
    runs: readonly IAutoMovieHumanConicSection.IFeatureRun[],
    freed: readonly number[] | undefined = undefined,
  ): IAutoMovieHumanConicSection.ILayout {
    return humanConicSectionFeatured(base, runs, freed);
  }

  /**
   * Converts base fields to the featured layout without changing the curve.
   *
   * Inserted features divide the arc after their assigned anchor by equal
   * projected steps on their frame chord. Freed medians retain their points
   * and tangents. Arc pieces use rational quadratic de Casteljau subdivision
   * (Farin, Curves and Surfaces for CAGD).
   *
   * @param values A section's field vector on `base`.
   * @param base Its layout.
   * @param runs The inserted feature runs (`featured`); a run after anchor `k` lies on the base arc from anchor `k` to `k + 1`.
   * @param freed The base medians turned into features.
   * @returns The field vector on `featured(base, runs, freed)`.
   */
  export function convert(
    values: readonly number[],
    base: IAutoMovieHumanConicSection.ILayout,
    runs: readonly IAutoMovieHumanConicSection.IFeatureRun[],
    freed: readonly number[] | undefined = undefined,
  ): number[] {
    return humanConicSectionConvert(values, base, runs, freed);
  }

  /** Unit of every field of a layout, in field order: each anchor's numbers, then one shoulder per arc. */
  export function units(
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieHumanConicSection.Unit[] {
    return humanConicSectionUnits(layout);
  }

  /** Offsets of every anchor's first field, and the offset of the first shoulder. */
  export function offsets(
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieHumanConicSection.IOffsetsResult {
    return humanConicSectionOffsets(layout);
  }

  /** Dependent anchors (`m`, `i`) by increasing level, the order they are resolved in. */
  export function dependents(
    layout: IAutoMovieHumanConicSection.ILayout,
  ): number[] {
    return humanConicSectionDependents(layout);
  }

  /**
   * Finds the nearest extreme on each side of the feature anchor.
   *
   * Wraps closed layouts. A layout without an extreme throws.
   */
  export function frame(
    k: number,
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieHumanConicSection.FrameResult {
    return humanConicSectionFrame(k, layout);
  }

  /**
   * Places the feature at `share` of the chord remaining after `previous`.
   *
   * Use zero for `previous` at the first feature of a run.
   */
  export function along(previous: number, share: number): number {
    return humanConicSectionAlong(previous, share);
  }

  /**
   * Places a feature point and tangent on the chord from `p0` to `p2`.
   *
   * `t` is the chord fraction. `o` offsets right of travel in millimetres.
   * `h` turns the tangent in radians from the chord direction.
   */
  export function place(
    p0: AutoMovieVector2Tuple,
    p2: AutoMovieVector2Tuple,
    t: number,
    o: number,
    h: number,
  ): IAutoMovieHumanConicSection.IPlaceResult {
    return humanConicSectionPlace(p0, p2, t, o, h);
  }

  /**
   * Recovers a feature's remaining-chord share, offset and tangent turn.
   *
   * `previous` is the preceding feature's position as a fraction of the chord.
   */
  export function unplace(
    p0: AutoMovieVector2Tuple,
    p2: AutoMovieVector2Tuple,
    p: AutoMovieVector2Tuple,
    heading: number,
    previous: number,
  ): IAutoMovieHumanConicSection.IUnplaceResult {
    return humanConicSectionUnplace(p0, p2, p, heading, previous);
  }

  /** The nearest resolved anchors before and after anchor `k`, each direction reading every anchor at most once; throws when none is resolved. */
  export function neighbours(
    k: number,
    done: readonly (AutoMovieVector2Tuple | null)[],
  ): IAutoMovieHumanConicSection.NeighboursResult {
    return humanConicSectionNeighbours(k, done);
  }

  /**
   * Bounds a stored shoulder to `[EDGE, FAIR]` and the layout minimum.
   *
   * Pass the arc index to select its minimum when the layout uses per-arc bounds.
   *
   * @param value The stored shoulder.
   * @param layout The layout it belongs to.
   * @param arc The arc's index among the shoulders, which selects its least when the layout lists one per arc.
   */
  export function shoulder(
    value: number,
    layout: IAutoMovieHumanConicSection.ILayout,
    arc: number | undefined = undefined,
  ): number {
    return humanConicSectionShoulder(value, layout, arc);
  }

  /**
   * Reads the uniform or per-arc minimum shoulder, if set.
   *
   * @param layout The layout.
   * @param arc The arc's index among the shoulders.
   */
  export function leastOf(
    layout: IAutoMovieHumanConicSection.ILayout,
    arc: number,
  ): number | undefined {
    return humanConicSectionLeastOf(layout, arc);
  }

  /** Confine a share to the model's bounds. */
  export function clamp(share: number): number {
    return humanConicSectionClamp(share);
  }

  /** Meeting point of two tangent lines; the chord midpoint when they are parallel. */
  export function meet(
    p0: AutoMovieVector2Tuple,
    t0: AutoMovieVector2Tuple,
    p2: AutoMovieVector2Tuple,
    t2: AutoMovieVector2Tuple,
  ): AutoMovieVector2Tuple {
    return humanConicSectionMeet(p0, t0, p2, t2);
  }

  /** Resolve a field vector into its closed chain. */
  export function resolve(
    values: readonly number[],
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieHumanConicSection.IChain {
    return humanConicSectionResolve(values, layout);
  }

  /**
   * Prepare the field offsets, guide order and anchor dependencies of a fixed
   * section layout. The returned reader resolves each new field vector into
   * independent points, tangents and shoulders.
   *
   * @param layout The fixed layout for every section read in this scope.
   * @returns The original section law applied to one field vector at a time.
   * @evidence contracts/development/implementation.md#principled-implementation Reuses the original layout offsets, extreme frame, dependent anchor order and arc limits. The section still resolves in their original order with the same geometric operations.
   * @evidence contracts/development/implementation.md#efficient-algorithms Layout scans, dependency sort and arc minimum selection occur once for the requested layout. Each field reading allocates only its own section data.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The closure borrows the fixed layout and its prepared topology for the caller's scope. No section result is retained between readings.
   * @evidence contracts/development/common.md#meaningful-documentation States the required fixed layout and the independent output of each field reading.
   */
  export function prepare(
    layout: IAutoMovieHumanConicSection.ILayout,
  ): (values: readonly number[]) => IAutoMovieHumanConicSection.IChain {
    return humanConicSectionPrepare(layout);
  }

  /**
   * Matches curvature at an anchor by adjusting its two adjacent shoulders.
   *
   * Choose an anchor with a listed arc on each side. The control triangles
   * hold fixed. The shoulders target their curvatures' geometric mean and
   * stay within model bounds (Farin, rational quadratic Bezier curves;
   * Pottmann, curvature continuous conic splines).
   *
   * @param values The section's field vector.
   * @param layout Its layout, not a mirror's last anchor: `k` must have an arc on either side in the listed anchors.
   * @param k The anchor.
   */
  export function continuous(
    values: readonly number[],
    layout: IAutoMovieHumanConicSection.ILayout,
    k: number,
  ): number[] {
    return humanConicSectionContinuous(values, layout, k);
  }

  /**
   * Carry the curvature-matched shoulder pair onto a resolved section. An
   * intermediate share interpolates their positive rational weights in log
   * space. The anchors and tangents continue to own the control triangles.
   */
  export function matchShoulders(
    chain: IAutoMovieViewChain.IInput,
    layout: IAutoMovieHumanConicSection.ILayout,
    k: number,
    share: number,
  ): [number, number] {
    return humanConicSectionMatchShoulders(chain, layout, k, share);
  }

  /** Build the engine's native conic chain from a field vector. */
  export function chain(
    values: readonly number[],
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieViewChain.ISection {
    return humanConicSectionChain(values, layout);
  }
}

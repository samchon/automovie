import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import * as implementation from "../internal/conic/humanConicSection";

/**
 * One section of a conic family as a short vector of named shape numbers,
 * read through a layout of anchors.
 *
 * A section is a closed chain of conic arcs through its anchors in
 * increasing phase. Every anchor is a point whose tangent the layout fixes
 * by rule, so no number is spent on a direction that anatomy already gives:
 *
 * - `u`: a point where the section runs parallel to the chart's `v` axis: a
 *   front or back extreme. Its numbers are its `u` and `v`; a `mid` anchor
 *   stands on the median line `v = 0` and has only `u`.
 * - `v`: a point where the section runs parallel to the `u` axis: a side
 *   extreme. Its numbers are its `u` and `v`.
 * - `m`: the median point of the conic triangle its two neighbours span:
 *   `S = M + f (A - M)` on the segment from the chord midpoint `M` to the
 *   meeting `A` of the neighbours' tangent lines, with the tangent parallel to
 *   the chord, as every conic has at its own median point. Its number is `f`.
 *   Its neighbours are the nearest anchors of a lower `level`, so medians
 *   nest: a level 2 median halves an arc a level 1 median already made.
 * - `i`: an inflection between two neighbours whose tangents are parallel.
 *   An S-shaped stretch crosses its own chord once, at the inflection, so
 *   the point is `P0 + t (P2 - P0)` and its tangent is the chord's direction
 *   turned by `d`. Its numbers are `t` and `d`.
 * - `f`: a point on one of the part's feature lines (a tip's ridge, a wing's
 *   top, a groove's floor or the inflection beside it), its tangent free. Each
 *   number is a field along the stations like every other, so the feature line
 *   is a smooth longitudinal control curve, the way an aircraft's lines are
 *   drawn, and a feature that fades away leaves its anchor on a smooth stretch.
 *   Every feature of a run stands on one chord, its frame's (`frame`: the
 *   extremes either side of the run), so the features keep their order round
 *   the section wherever they fade, as an `i` anchor keeps it. Its numbers are
 *   its share of what is left of that chord past the feature before it
 *   (`along`), its offset `o` square to the chord in millimetres outward, and
 *   its tangent's turn `h` from the chord's direction, radians (`place`). Read
 *   as free chart coordinates, f1's nose's six feature lines left that order
 *   at 146 of 157 stations where its alar crease and wing fade; each on the
 *   chord from the feature before it, a tenth of a millimetre at one feature
 *   turned the next one's chord past its arc's own turn and the fit stood
 *   against those walls in both directions.
 *
 * After the anchors come the shoulders, one per arc between consecutive
 * anchors: the conic shoulder `rho = |M S| / |M A|` of the engine's native
 * chain (`AutoMovieEngineViewChain`). A `mirror` layout lists the anchors of the
 * half `v >= 0` from the front median anchor to the back median anchor and
 * reflects them, so a bilateral section spends its numbers once.
 *
 * Shares (`f`, `t`, shoulders) are confined to `[EDGE, 1 - EDGE]` inside the
 * model itself, and shoulders to at most `FAIR`, so an offline fit, the
 * authored numbers and the generated surface read one curve.
 */
export namespace AutoMovieHumanConicSection {
  /** The limb layout: four extremes, each quarter halved `depth` times by nested medians (4, 8 or 16 conics). */
  export function limb(depth: number): IAutoMovieHumanConicSection.ILayout {
    return implementation.limb(depth);
  }

  /**
   * The lens layout: a long thin section with its length along the chart's `v`, its two faces' extremes on the median line `v = 0` and
   * its two ends' extremes free, each quarter halved `depth` times by nested medians. A flat face has no one extreme: a free face extreme
   * of a lens 30 mm long and 5 thick wandered from one end of its face to the other between neighbouring stations (the ear's plate), and
   * the engine's chain between such stations was refused. On the median line each face's extreme stands where the path crosses the
   * lens, at one number each, and the lens's two ends, where it turns, carry the free extremes.
   */
  export function lens(depth: number): IAutoMovieHumanConicSection.ILayout {
    return implementation.lens(depth);
  }

  /**
   * The bilateral layout: the front and back extremes on the median line and one side extreme between them, each arc halved `depth` times
   * by nested medians, the half reflected in the median line (4, 8 or 16 conics). A section symmetric about the median plane has its
   * front and back extremes on that plane with their tangents square to it, so those extremes cost one number each and the half the rest;
   * fitted as a limb, such a section spends twice the numbers and its front and back anchors wander off the median line wherever the
   * front is flat, each drawing the crease where two conics meet along the skin.
   */
  export function bilateral(
    depth: number,
  ): IAutoMovieHumanConicSection.ILayout {
    return implementation.bilateral(depth);
  }

  /**
   * The limb layout of the given median depth with a groove after each listed anchor: two inflections and the groove's own median between
   * them, `[i, m, i]`, the inflections a level deeper than every median and the groove's median a level deeper again, so each inflection
   * stands on the chord of the anchors round it and the groove's floor on the triangle of its two inflections. Across a family the
   * inflections' shares and turns are fields like every other, so each groove's two inflection lines run along the stations as smooth
   * curves, the way conic lofting draws a concavity with one more control line. On `limb(1)` a groove seeds an admissible chain only after
   * a `u` extreme (anchors 0 and 4).
   *
   * @param depth The limb's median depth.
   * @param after Indices into `limb(depth).anchors` after which a groove stands, each at most once.
   */
  export function inflected(
    depth: number,
    after: readonly number[],
  ): IAutoMovieHumanConicSection.ILayout {
    return implementation.inflected(depth, after);
  }

  /**
   * A base layout with feature runs inserted after given anchors, and the listed median anchors (`m`) of the base turned into feature
   * anchors (`f`) at the same place in the order. Only the model's own anchor kinds are used.
   *
   * A median stands on the triangle of the nearest anchors already resolved when it is (`neighbours`), which are the feature anchors
   * once any stand in its run, since features resolve before every median (`resolve`); its tangent is then parallel to a different
   * chord (`resolve`: a median's tangent is its neighbours' chord). So a feature inserted beside a median moves that median, and no field
   * vector of the featured layout reproduces the stored section there. Turned into a feature anchor, the old median keeps its own point
   * and tangent, and a stored wall of the base layout converts exactly (`convert`): each inserted feature splits a stored conic arc at
   * an interior point into two conic arcs, which de Casteljau's construction on the rational quadratic's homogeneous controls gives
   * exactly (Farin, Curves and Surfaces for CAGD, rational quadratic Bezier curves).
   *
   * @param base The layout the features go into.
   * @param runs After which anchor of `base` each run of feature anchors stands.
   * @param freed Indices in `base` of median anchors (`m`) turned into feature anchors.
   */
  export function featured(
    base: IAutoMovieHumanConicSection.ILayout,
    runs: readonly IAutoMovieHumanConicSection.IFeatureRun[],
    freed?: readonly number[],
  ): IAutoMovieHumanConicSection.ILayout {
    return implementation.featured(base, runs, freed);
  }

  /**
   * The field vector of `featured(base, runs, freed)` that draws the same closed chain as `values` on `base`: every base anchor where it
   * was (a freed median as a feature at its own point and tangent), each run's features on the base arc that follows the anchor they
   * stand after, at equal steps of their projection on their frame's chord between the arc's two ends (so a feature's share along the
   * chord, the number a featured layout stores, is a smooth function of the base's fields), and every shoulder that of its piece of the
   * base arc.
   * A piece `[a, b]` of the rational quadratic with homogeneous controls `(P0, 1), (w P1, w), (P2, 1)` has the blossom controls
   * `B(a, a)`, `B(a, b)`, `B(b, b)`, so its middle weight normalised by its end weights is `W1 / sqrt(W0 W2)` and its shoulder
   * `w / (1 + w)` (the shoulder `rho = |M S| / |M A|` of a conic of middle weight `w`).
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
    freed?: readonly number[],
  ): number[] {
    return implementation.convert(values, base, runs, freed);
  }

  /** Unit of every field of a layout, in field order: each anchor's numbers, then one shoulder per arc. */
  export function units(
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieHumanConicSection.Unit[] {
    return implementation.units(layout);
  }

  /** Offsets of every anchor's first field, and the offset of the first shoulder. */
  export function offsets(
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieHumanConicSection.IOffsetsResult {
    return implementation.offsets(layout);
  }

  /** Dependent anchors (`m`, `i`) by increasing level, the order they are resolved in. */
  export function dependents(
    layout: IAutoMovieHumanConicSection.ILayout,
  ): number[] {
    return implementation.dependents(layout);
  }

  /**
   * The two extremes a feature anchor `k` stands between: the nearest `u` or `v` anchor before it and the nearest after it, in the
   * layout's order (round the end of the list for a closed layout). Every feature of a run shares this frame and its chord. Each
   * direction reads every anchor at most once and throws for a layout with no extreme, which frames no feature.
   */
  export function frame(
    k: number,
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieHumanConicSection.FrameResult {
    return implementation.frame(k, layout);
  }

  /**
   * Where along its frame's chord a feature anchor stands: the feature before it in the run at `previous` (0 at the run's first), its
   * own share `share` of what is left of the chord after that. Each feature then stands past the one before it by construction.
   */
  export function along(previous: number, share: number): number {
    return implementation.along(previous, share);
  }

  /**
   * A feature point on the chord from `p0` to `p2`: at `t` of the way along it, the offset `o` square to it, millimetres outward (to the
   * right of travel, which is outward on a counter-clockwise section), and its tangent the chord's direction turned by `h` radians.
   */
  export function place(
    p0: AutoMovieVector2Tuple,
    p2: AutoMovieVector2Tuple,
    t: number,
    o: number,
    h: number,
  ): IAutoMovieHumanConicSection.IPlaceResult {
    return implementation.place(p0, p2, t, o, h);
  }

  /**
   * The numbers `[share, o, h]` of a feature point `p` with the tangent heading `heading` on the chord from `p0` to `p2`, the feature
   * before it in the run at `previous` of the way along (`along`, `place`), and how far along the chord `p` itself stands.
   */
  export function unplace(
    p0: AutoMovieVector2Tuple,
    p2: AutoMovieVector2Tuple,
    p: AutoMovieVector2Tuple,
    heading: number,
    previous: number,
  ): IAutoMovieHumanConicSection.IUnplaceResult {
    return implementation.unplace(p0, p2, p, heading, previous);
  }

  /** The nearest resolved anchors before and after anchor `k`, each direction reading every anchor at most once; throws when none is resolved. */
  export function neighbours(
    k: number,
    done: readonly (AutoMovieVector2Tuple | null)[],
  ): IAutoMovieHumanConicSection.NeighboursResult {
    return implementation.neighbours(k, done);
  }

  /**
   * A stored shoulder as the model reads it: inside `[EDGE, FAIR]`, and at least the layout's `least`. A fit may store a shoulder past those
   * bounds where it changes nothing at the fitted sections; between the knots the field's natural cubic then crosses a bound and the arc
   * holds still there while its neighbours move, which draws a level line across the wall.
   *
   * @param value The stored shoulder.
   * @param layout The layout it belongs to.
   * @param arc The arc's index among the shoulders, which selects its least when the layout lists one per arc.
   */
  export function shoulder(
    value: number,
    layout: IAutoMovieHumanConicSection.ILayout,
    arc?: number,
  ): number {
    return implementation.shoulder(value, layout, arc);
  }

  /**
   * The least shoulder of one arc of a layout (`ILayout.least`): the layout's one number, or that arc's entry of its list; undefined
   * where the layout sets none.
   *
   * @param layout The layout.
   * @param arc The arc's index among the shoulders.
   */
  export function leastOf(
    layout: IAutoMovieHumanConicSection.ILayout,
    arc: number,
  ): number | undefined {
    return implementation.leastOf(layout, arc);
  }

  /** Confine a share to the model's bounds. */
  export function clamp(share: number): number {
    return implementation.clamp(share);
  }

  /** Meeting point of two tangent lines; the chord midpoint when they are parallel. */
  export function meet(
    p0: AutoMovieVector2Tuple,
    t0: AutoMovieVector2Tuple,
    p2: AutoMovieVector2Tuple,
    t2: AutoMovieVector2Tuple,
  ): AutoMovieVector2Tuple {
    return implementation.meet(p0, t0, p2, t2);
  }

  /** Resolve a field vector into its closed chain. */
  export function resolve(
    values: readonly number[],
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieHumanConicSection.IChain {
    return implementation.resolve(values, layout);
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
    return implementation.prepare(layout);
  }

  /**
   * The field vector with the shoulders of the two arcs that meet at anchor `k` set so the section's curvature is continuous there, each
   * arc keeping its triangle (its two end points and the meeting of their tangents).
   *
   * Two conics that meet at an anchor share its tangent but not its curvature, and where one arc ends nearly flat and the next starts sharply
   * bent the wall turns within a few millimetres along the anchor's whole station line: f1's trunk over the hips met at its first median with
   * curvatures of 1.2 and 308 per metre and drew an upright line down each hip. For a rational quadratic with end weights 1 and middle
   * weight `w = rho / (1 - rho)` the curvature at an end is `|(P1 - P0) x (P2 - P1)| / (w^2 |leg|^3)`, the leg the side of the triangle at
   * that end (Farin, rational quadratic Bezier curves; Pottmann, curvature continuous conic splines). Both curvatures are brought to their
   * geometric mean, so each arc's weight moves by the same factor; the shoulders stay within the model's bounds, where the joint is as near
   * G2 as they allow. Merged into one conic instead (both halves of one arc split at its shoulder), the hip's shape moved further.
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
    return implementation.continuous(values, layout, k);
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
    return implementation.matchShoulders(chain, layout, k, share);
  }

  /** Build the engine's native conic chain from a field vector. */
  export function chain(
    values: readonly number[],
    layout: IAutoMovieHumanConicSection.ILayout,
  ): IAutoMovieViewChain.ISection {
    return implementation.chain(values, layout);
  }
}

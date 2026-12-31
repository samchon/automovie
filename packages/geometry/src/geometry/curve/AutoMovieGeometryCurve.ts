import type {
  AutoMovieVector3Tuple,
  IAutoMovieBernsteinCurvePiece64,
  IAutoMovieBicubicAtlas64,
  IAutoMovieBicubicAtlasTessellation64,
  IAutoMovieCanonicalBoundaryPhase64,
  IAutoMovieContourLoft64,
  IAutoMovieContourLoftEmission64,
  IAutoMovieContourLoftSink64,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveLengthMeasurement64,
  IAutoMovieCurvePrimitive64,
  IAutoMovieError,
  IAutoMovieEvaluateBernstein64,
  IAutoMovieEvaluateCurve64,
  IAutoMovieEvaluateHermiteGregory64,
  IAutoMovieEvaluateImplicitProjection64,
  IAutoMovieGenerateSupportCurve64,
  IAutoMovieGeometryError,
  IAutoMovieLocalHermiteStream64,
  IAutoMovieMeasureCurveLength64,
  IAutoMovieNearestContourIntervals64,
  IAutoMoviePlanLocalHermite64,
  IAutoMoviePrepareBicubicAtlasBoundary64,
  IAutoMovieResult,
  IAutoMovieTessellateContourPath64,
  IAutoMovieTessellateParametricAtlas64,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import * as implementation from "../../internal/curve/engineCurve";
import type { IAutoMovieBicubicAtlasPlan64 } from "../surface/IAutoMovieBicubicAtlasPlan64";
import type { IAutoMovieBicubicAtlasRegistry64 } from "../surface/IAutoMovieBicubicAtlasRegistry64";
import type { IAutoMovieBicubicAtlasVertex64 } from "../surface/IAutoMovieBicubicAtlasVertex64";
import type { IAutoMovieAdmitContourEvents64 } from "./IAutoMovieAdmitContourEvents64";
import type { IAutoMovieContourLoftCurves64 } from "./IAutoMovieContourLoftCurves64";
import type { IAutoMovieMeasureContourFace64 } from "./IAutoMovieMeasureContourFace64";
import type { IAutoMovieObservation } from "./IAutoMovieObservation";
import type { IAutoMoviePlanContourSlabs64Props } from "./IAutoMoviePlanContourSlabs64Props";
import type { IAutoMoviePlanContourSlabs64Slab } from "./IAutoMoviePlanContourSlabs64Slab";
import type { IAutoMoviePlanContourWalks64Plans } from "./IAutoMoviePlanContourWalks64Plans";
import type { IAutoMoviePlanContourWalks64Ring } from "./IAutoMoviePlanContourWalks64Ring";
import type { IAutoMoviePrepareContourBoundaries64 } from "./IAutoMoviePrepareContourBoundaries64";
import type { IAutoMoviePrepareContourBoundaries64Group } from "./IAutoMoviePrepareContourBoundaries64Group";
import type { IAutoMoviePrepareContourBoundaries64Ring } from "./IAutoMoviePrepareContourBoundaries64Ring";
import type {
  IAutoMoviePrepareContourDocument64Document,
} from "./IAutoMoviePrepareContourDocument64Document";
import type { IAutoMovieRefineContourInteractions64 } from "./IAutoMovieRefineContourInteractions64";
import type { IAutoMovieRefineContourInteractions64Ring } from "./IAutoMovieRefineContourInteractions64Ring";
import type { IAutoMovieSampleContourRing64 } from "./IAutoMovieSampleContourRing64";
import type { IAutoMovieSplitContourLeaf64 } from "./IAutoMovieSplitContourLeaf64";

/** Public operations for Auto Movie Engine Curve. */
export namespace AutoMovieGeometryCurve {
  /**
   * Admit saved event addresses and quarantine defective incident declarations.
   * A missing saved bracket cannot be located and refuses globally. Within a
   * known bracket, invalid terminals, coordinates, incidence or names remain
   * local reasons; no replacement terminal, contour association or critical
   * coordinate is inferred. Duplicate names quarantine every participant rather
   * than selecting one owner.
   *
   * @returns The events with their local reasons, or `null` with the error of
   *   the event whose bracket is missing.
   */
  export function admitContourEvents64(
    input: IAutoMovieContourLoft64,
  ): IAutoMovieResult<
    IAutoMovieAdmitContourEvents64.IResult,
    IAutoMovieGeometryError,
    null
  > {
    return implementation.admitContourEvents64(input);
  }

  /**
   * Admit explicit adjacent intervals while retaining independent usable
   * groups.
   */
  export function admitContourIntervals64(
    props: IAutoMoviePlanContourSlabs64Props,
  ): Map<number, IAutoMovieContourLoft64.IInterval> {
    return implementation.admitContourIntervals64(props);
  }

  /**
   * Admit a complete millimetre curve and its declared phase chart.
   *
   * Polynomial and rational Bernstein pieces have whole degrees and dense
   * finite coefficient arrays. Rational weights are positive and finite. An
   * optional control cache must agree with the finite represented
   * numerator-to-denominator quotients. Piece phase widths increase the
   * cumulative phase at each step. A hybrid piece uses a unit axis. An analytic
   * oval uses orthonormal axes and positive radii over one turn.
   *
   * @param curve The caller's generating coefficients and phase units.
   * @throws Error when the representation fails admission.
   */
  export function assertCurve64(curve: IAutoMovieCurvePrimitive64): void {
    implementation.assertCurve64(curve);
  }

  /**
   * Check a named cubic boundary and its longitudinal derivative field.
   *
   * The closed section's name equals the boundary ID, and its phase widths sum
   * exactly to one turn. Positions use millimetres, and fullJ holds one
   * four-control derivative span per section span in millimetres per
   * longitudinal millimetre. Axis and derivative vectors must contain three
   * finite components.
   */
  export function assertCurveBoundary64(
    boundary: IAutoMovieCurveBoundary64,
  ): void {
    return implementation.assertCurveBoundary64(boundary);
  }

  /**
   * Plan bicubic atlas leaves under a shared cell budget.
   *
   * Use millimetre coefficients and positive finite tolerance. Unrepresentable
   * estimates leave local diagnostics. Unresolved cells are omitted unless the
   * coarse policy retains finite leaves.
   *
   * Validate policy, boundary data and registry IDs. Cell and chunk minima are
   * one and three. The first vertex index defaults to zero.
   *
   * @param input Canonical atlas and finite positive tolerance. Cell and chunk
   *   limits are safe integers with minima of one and three, respectively. The
   *   first vertex index is a nonnegative safe integer and defaults to zero.
   *   Patch and authority coefficient IDs are safe in-range registry indices.
   *   Supply Boolean retention flags when requesting optional output buffers.
   * @param SIDES Control slots for each oriented patch side.
   * @returns Prepared boundary data and retained plans with diagnostics.
   * @throws Error for malformed global policy, registry addresses or boundary
   *   declarations. A nonfinite arithmetic estimate leaves an empty local plan
   *   with its diagnostic.
   */
  export function bicubicAtlasPlan64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
    SIDES: readonly (readonly number[])[],
  ): IAutoMovieBicubicAtlasPlan64.IResult {
    return implementation.bicubicAtlasPlan64(input, SIDES);
  }

  /**
   * Register exact edge phases, incidence and the last use of each boundary
   * point before atlas emission.
   */
  export function bicubicAtlasRegistry64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
    prepared: IAutoMovieBicubicAtlasPlan64.IResult,
  ): IAutoMovieBicubicAtlasRegistry64.IResult {
    return implementation.bicubicAtlasRegistry64(input, prepared);
  }

  /**
   * Create the current patch vertex owner while reading the live generator
   * chunk for each allocation.
   */
  export function bicubicAtlasVertex64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
    prepared: IAutoMovieBicubicAtlasPlan64.IResult,
    registered: IAutoMovieBicubicAtlasRegistry64.IResult,
    p: number,
    patch: IAutoMovieBicubicAtlas64.IPatch,
    phaseMaps: Map<number, IAutoMovieCanonicalBoundaryPhase64[]>[],
    local: Map<string, IAutoMovieBicubicAtlas64.IVertex>,
    cursor: IAutoMovieBicubicAtlasVertex64.ICursor,
    currentChunk: () => IAutoMovieBicubicAtlasTessellation64.IChunk,
    jet: IAutoMovieBicubicAtlasVertex64.Jet,
  ): (
    sample: IAutoMovieBicubicAtlas64.ISample,
  ) => IAutoMovieBicubicAtlas64.IVertex {
    return implementation.bicubicAtlasVertex64(
      input,
      prepared,
      registered,
      p,
      patch,
      phaseMaps,
      local,
      cursor,
      currentChunk,
      jet,
    );
  }

  /**
   * Admit a positive normalized piecewise phase chart without changing its
   * coefficients. Cumulative boundaries must be representably increasing; only
   * the final endpoint absorbs the declared binary64 summation roundoff.
   */
  export function compileNormalizedPhases64(
    widths: readonly number[],
    count: number,
  ): number[] {
    return implementation.compileNormalizedPhases64(widths, count);
  }

  /**
   * Accumulate emitted contour-face area vectors and normalize each vertex
   * once, in any one unit of the positions. A vertex whose areas nearly cancel
   * is summed exactly, and only an exactly zero sum gives a zero normal.
   */
  export function computeContourNormals64(
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
  ): number[] {
    return implementation.computeContourNormals64(vertices, triangles);
  }

  /**
   * Evaluate one Bernstein piece and its local derivative at t in [0,1].
   *
   * The normalized parameter is finite and includes both endpoints. Position is
   * in millimetres and the derivative is per unit local t. Polynomial and
   * rational fields retain their declared degrees. A hybrid piece uses its
   * separate polynomial degree along its axis.
   *
   * @param piece Complete generating coefficients with finite controls and
   *   positive finite weights for rational pieces.
   * @param t Finite local parameter, including 0 and 1.
   * @returns Owned position and local derivative triples.
   * @throws Error for invalid coefficients or domain, inconsistent cache or
   *   unrepresentable result arithmetic.
   */
  export function evaluateBernstein64(
    piece: IAutoMovieBernsteinCurvePiece64,
    t: number,
  ): IAutoMovieEvaluateBernstein64.IResult {
    return implementation.evaluateBernstein64(piece, t);
  }

  /**
   * Snapshot a Bernstein piece for repeated evaluation on [0, 1].
   *
   * @param piece Complete local coefficients as for `evaluateBernstein64`.
   * @returns A reader of owned millimetre points and derivatives per unit t.
   * @throws Error during preparation for an invalid piece or during a read
   *   for a parameter outside the domain or unrepresentable arithmetic.
   */
  export function prepareBernstein64(
    piece: IAutoMovieBernsteinCurvePiece64,
  ): (t: number) => IAutoMovieEvaluateBernstein64.IResult {
    return implementation.prepareBernstein64(piece);
  }

  /**
   * Evaluate a millimetre curve and its tangent in the declared phase chart.
   *
   * A finite nonnegative phase lies within the summed piece widths, or one turn
   * for an analytic oval. Interior seams select the following piece. The final
   * endpoint selects local 1 of the last piece. The tangent is millimetres per
   * declared parameter unit.
   *
   * @param curve Complete curve coefficients and phase chart.
   * @param parameter Finite phase on the curve's closed parameter interval.
   * @returns Curve point and phase derivative.
   * @throws Error for invalid input or unrepresentable point or tangent.
   */
  export function evaluateCurve64(
    curve: IAutoMovieCurvePrimitive64,
    parameter: number,
  ): IAutoMovieEvaluateCurve64.IResult {
    return implementation.evaluateCurve64(curve, parameter);
  }

  /**
   * Snapshot a curve and its phase chart for repeated point and tangent reads.
   *
   * Interior seams select the following piece. The final endpoint selects
   * local 1 on the last piece. An analytic oval spans one turn.
   *
   * @param curve Complete coefficients and phase chart as for `evaluateCurve64`.
   * @returns A reader of owned millimetre points and tangents per phase unit.
   * @throws Error during preparation for an invalid curve or during a read
   *   for a phase outside the chart or unrepresentable arithmetic.
   */
  export function prepareCurve64(
    curve: IAutoMovieCurvePrimitive64,
  ): (parameter: number) => IAutoMovieEvaluateCurve64.IResult {
    return implementation.prepareCurve64(curve);
  }

  /**
   * Evaluate a rational Hermite transfinite chart and its analytic first
   * partials. Four boundary functions carry position, along-edge tangent, cross
   * derivative and its along-edge derivative, in bottom/right/top/left order.
   * Cross derivatives always follow increasing chart u or v, independently of
   * boundary walk. Corner positions and first derivatives must be compatible;
   * mixed derivatives may differ. Distance-weighted Gregory twists reconcile
   * those mixed corner values. The result is rational, with removable corner
   * limits, and is not a bicubic.
   */
  export function evaluateHermiteGregory64(
    edges: readonly IAutoMovieEvaluateHermiteGregory64.Boundary[],
    u: number,
    v: number,
  ): IAutoMovieEvaluateHermiteGregory64.IResult {
    return implementation.evaluateHermiteGregory64(edges, u, v);
  }

  /**
   * Move a point along one declared constant physical direction onto the nearest
   * crossing of an implicit level, ahead or behind.
   *
   * Seed and target first derivatives use the caller's same parameter domain;
   * optional second derivatives are propagated analytically for curve consumers.
   * With `maxCurvature`, a missing level rules out a crossing within the
   * search distance. A reported touch can hide two crossings closer than
   * the search resolution or rounding permits. Both failures include samples
   * over sixteen ray intervals. Without a stated bound the search estimates
   * curvature from the field and returns `proven: false` on success.
   */
  export function evaluateImplicitProjection64(
    props: IAutoMovieEvaluateImplicitProjection64.IProps,
  ): IAutoMovieEvaluateImplicitProjection64.IResult {
    return implementation.evaluateImplicitProjection64(props);
  }

  /**
   * Generate indexed loft strips from cubic sections and declared topology.
   *
   * Explicit interval groups and critical incidence determine continuation
   * where supplied. Keep unsupported groups local and require section brackets
   * around critical events. Use the fixed-seam tiling of Fuchs, Kedem and
   * Uselton (1977, https://www.cs.jhu.edu/~misha/Fall13b/Papers/Fuchs77.pdf).
   *
   * Emit retained faces in source order and convert millimetres to metres
   * once. Keep diagnostics and displayable positive-area geometry when
   * qualification fails. A fixed-seam result does not prove embedding or a
   * global cyclic optimum.
   */
  export function generateContourLoft64(
    input: IAutoMovieContourLoft64,
    sink: IAutoMovieContourLoftSink64,
  ): IAutoMovieContourLoftEmission64 {
    return implementation.generateContourLoft64(input, sink);
  }

  /**
   * Approximate a convex Fourier support function as a closed planar Bézier
   * curve, in an authored plane frame or the local X/Z plane.
   *
   * Supply finite harmonic pairs in millimetres. The zeroth has positive cosine
   * and zero sine. State the number of equal angular spans, or the distance the
   * polynomial may lie from the analytic curve. Phase is in turns. The curve
   * position is h times the outward normal plus h' times the tangent, and
   * h + h'' must stay positive. A stated distance takes the fewest spans whose
   * remainder estimate keeps it, and the phase widths sum to exactly one turn.
   *
   * The analytic perimeter integrates the support function in millimetres. The
   * radius and Hermite remainder are finite numerical estimates of analytic
   * bounds. They qualify the chosen polynomial representation.
   *
   * @throws Error for invalid harmonics or partition, unresolved positive
   *   curvature radius, a stated distance below the rounding of the controls or
   *   qualifications and controls that overflow.
   */
  export function generateSupportCurve64(
    props: IAutoMovieGenerateSupportCurve64.IProps,
  ): IAutoMovieGenerateSupportCurve64.IResult {
    return implementation.generateSupportCurve64(props);
  }

  /**
   * Measure twice a contour face's area in square millimetres and, at the
   * coordinates that a mesh publishes, in square metres.
   *
   * Each value is zero exactly when its three corners are collinear.
   */
  export function measureContourFace64(
    p: AutoMovieVector3Tuple,
    q: AutoMovieVector3Tuple,
    r: AutoMovieVector3Tuple,
  ): IAutoMovieMeasureContourFace64.IResult {
    return implementation.measureContourFace64(p, q, r);
  }

  /**
   * Measure the millimetre length of an admitted cubic curve to a permitted
   * deviation.
   *
   * Integrate each span's local speed at eight interior Gauss–Legendre nodes and
   * halve a part until the bound on its error fits the deviation. The returned
   * difference is an upper bound on the error of the length, including
   * rounding, and not a comparison of two estimates. It exceeds the deviation
   * only by what rounding leaves unresolved. An integrated length that overflows
   * and a deviation that is not positive raise an error.
   *
   * @param curve Admitted curve in millimetres.
   * @param deviationMm Permitted deviation of the length, millimetres.
   * @param work Optional observer of this measurement alone, charged before each
   *   part of a span. It is not kept and changes no answer. One that throws
   *   leaves no answer.
   */
  export function measureCubicCurveLength64(
    curve: IAutoMovieCubicBezierCurve64,
    deviationMm: number,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieCurveLengthMeasurement64 {
    return implementation.measureCubicCurveLength64(curve, deviationMm, work);
  }

  /**
   * Estimate curve length in millimetres from samples of its derivative.
   *
   * Use pure derivatives in millimetres per chart unit on finite increasing
   * charts. Supply speed bounds for every piece to enclose the published
   * length. A panel limit or rounding can leave the target undecided.
   * Without bounds a feature between nodes can escape both estimates.
   * A checked derivative returns its findings at the first failed sample.
   *
   * @param pieces Original derivative readers with finite closed domains.
   * @param deviationMm Target total error in millimetres, estimated when bounds are absent.
   * @returns Finite finer length and remaining difference in millimetres, or the
   * findings from a refused original derivative, chart or quadrature step.
   */
  export function measureCurveLength64<ErrorT extends IAutoMovieError>(
    pieces: readonly IAutoMovieMeasureCurveLength64.ICheckedPiece<ErrorT>[],
    deviationMm: number,
    checked: true,
  ): IAutoMovieResult<IAutoMovieMeasureCurveLength64.IMeasurement, ErrorT | IAutoMovieGeometryError, null>;
  export function measureCurveLength64(
    pieces: IAutoMovieMeasureCurveLength64.IPieces,
    deviationMm: number,
  ): IAutoMovieMeasureCurveLength64.IMeasurement;
  export function measureCurveLength64<ErrorT extends IAutoMovieError>(
    pieces: readonly (IAutoMovieMeasureCurveLength64.IPiece | IAutoMovieMeasureCurveLength64.ICheckedPiece<ErrorT>)[],
    deviationMm: number,
    checked?: true,
  ): IAutoMovieMeasureCurveLength64.IMeasurement | IAutoMovieResult<IAutoMovieMeasureCurveLength64.IMeasurement, ErrorT | IAutoMovieGeometryError, null> {
    const result = implementation.measureCurveLength64(pieces, deviationMm);
    if (checked === true) return result;
    if (!result.success)
      throw new Error(result.errors.map(({ reason }) => reason).join("\n"));
    return result.value;
  }

  /**
   * Guess the continuation of section loops from their distance, as the
   * intervals a contour loft takes. The caller owns the guess and may correct
   * it before the loft reads it.
   */
  export function nearestContourIntervals64(
    input: IAutoMovieNearestContourIntervals64,
  ): IAutoMovieContourLoft64.IInterval[] {
    return implementation.nearestContourIntervals64(input);
  }

  /**
   * Plan contour slabs from the declared incidence, using exact event brackets
   * and local loop ordinals. Missing or conflicting local partitions remain diagnosed gaps; independent
   * valid groups survive without rematching them. It supports ordinary
   * one-to-one strips and isolated regular simple events; sector order,
   * handles, critical clusters and injectivity are not inferred.
   */
  export function planContourSlabs64(
    props: IAutoMoviePlanContourSlabs64Props,
  ): IAutoMoviePlanContourSlabs64Slab[] {
    return implementation.planContourSlabs64(props);
  }

  /**
   * Freezes branch slit choices before emission and expands them through shared
   * contour refinements. Resolving a singleton or a prepared selection closes
   * preparation. An unknown selection throws and leaves preparation open.
   * Keep ring order and point identities fixed during resolution. Polygon-chord slit
   * parameters are chosen once; the insertion callback supplies the actual
   * source-authoritative endpoint. Subsequent cuts of the same sheet edge
   * enrich that walk without recomputing a nearest point or welding separate
   * sheets by their coordinates.
   */
  export function planContourWalks64<R extends IAutoMoviePlanContourWalks64Ring>(
    owner: (point: AutoMovieVector3Tuple) => R | undefined,
    identity: (point: AutoMovieVector3Tuple) => string | undefined,
    inserted: (
      point: AutoMovieVector3Tuple,
      a: AutoMovieVector3Tuple,
      b: AutoMovieVector3Tuple,
      t: number,
    ) => void,
  ): IAutoMoviePlanContourWalks64Plans<R> {
    return implementation.planContourWalks64<R>(owner, identity, inserted);
  }

  /**
   * Prepare a physical-station Hermite field and its bounded interval planner.
   *
   * The field keeps its own station spacings, phases and controls. A plan reads
   * the input again only for its name, number of paths, tolerance and cell
   * budget, so keep those while planning. A plan computes one interval on
   * demand. Its error bounds are rounded upward. An
   * unrepresentable derivative estimate or exhausted cell budget explains why
   * the interval has no retained leaves.
   *
   * @param input Named station run with finite positive tolerance, a positive
   *   safe integer cell cap and a safe integer chunk cap of at least three. The
   *   first vertex index is a nonnegative safe integer and defaults to zero.
   * @returns The prepared field and its interval planner.
   * @throws Error for inadmissible input or unsupported work limits.
   */
  export function planLocalHermite64(
    input: IAutoMovieLocalHermiteStream64.IInput,
  ): IAutoMoviePlanLocalHermite64.IResult {
    return implementation.planLocalHermite64(input);
  }

  /**
   * Prepare canonical curves, coefficient identities and one binding for every
   * side of every patch. A side without a stated binding takes the interval
   * stated for a side with the same four control IDs, or the whole of the cubic
   * of its own four. Every constructed coefficient is shared by its
   * declared ID before tessellation; independently evaluated conflicting
   * assignments omit only incident patches. Exact positions validate existing
   * relations and never create identities. Equal restricted nets with different
   * named intervals retain their finite fields; inter-authority tessellation
   * sharing remains an explicit unqualified relation. Authority control IDs are
   * safe integer registry addresses, and the endpoints of each binding are
   * distinct finite values in [0, 1]. Keep inputs immutable while using the
   * returned closures.
   */
  export function prepareBicubicAtlasBoundary64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
    sides: readonly (readonly number[])[],
  ): IAutoMoviePrepareBicubicAtlasBoundary64.IResult {
    return implementation.prepareBicubicAtlasBoundary64(input, sides);
  }

  /**
   * Reach one shared-boundary refinement state before choosing and freezing any
   * branch slit. A later interaction can refine a path shared with an earlier
   * group, so all groups are revisited until no source restriction changes.
   * Source-authoritative slit insertion can change chords again, so its final
   * rings pass through the same refinement fixed point. Slit phases remain
   * fixed while cached walks expand through these shared refinements. Every
   * incident slab then uses the same ring objects and inherited phase
   * identities; separate coordinates are never welded. Unresolved geometric
   * qualification remains diagnostic while finite geometry stays admissible.
   */
  export function prepareContourBoundaries64<
    R extends IAutoMoviePrepareContourBoundaries64Ring,
    G extends IAutoMoviePrepareContourBoundaries64Group,
  >(
    plans: IAutoMoviePrepareContourBoundaries64.IPlans<G>,
    rings: R[][],
    coordinates: readonly number[],
    leaf: (
      point: AutoMovieVector3Tuple,
    ) => IAutoMovieContourLoftCurves64.ILeaf | undefined,
    register: (ring: R, knot: IAutoMovieContourLoftCurves64.IKnot) => void,
    prepareSlit: (rings: R[], selection: number[]) => void,
    toleranceMm: number,
  ): IAutoMoviePrepareContourBoundaries64.IResult<G> {
    return implementation.prepareContourBoundaries64<R, G>(
      plans,
      rings,
      coordinates,
      leaf,
      register,
      prepareSlit,
      toleranceMm,
    );
  }

  /**
   * Admit saved contour events and build the local physical section document.
   *
   * @returns The document. When only interval addresses are refused, the
   *   document comes with their errors. Any other failure has `null`.
   */
  export function prepareContourDocument64(
    input: IAutoMovieContourLoft64,
  ): IAutoMovieResult<
    IAutoMoviePrepareContourDocument64Document,
    IAutoMovieGeometryError,
    IAutoMoviePrepareContourDocument64Document | null
  > {
    return implementation.prepareContourDocument64(input);
  }

  /**
   * Refine interacting display chords from their retained Bernstein
   * restrictions before slit ownership freezes. A dominant-plane projection is
   * used for the common planar section; exact dyadic orientation tests detect
   * intersections of the represented binary64 chords. Only a contacted curved
   * source restriction is split, retaining its original physical tolerance,
   * parameter interval and existing endpoint identity. A genuine linear contact
   * or exhausted numeric subdivision remains explicit and keeps finite
   * geometry. This is not a certificate of source-curve simplicity, injectivity
   * or exact floating-point subdivision. Actual predicate/refinement counts are
   * returned.
   */
  export function refineContourInteractions64<
    R extends IAutoMovieRefineContourInteractions64Ring,
  >(
    rings: R[],
    selection: number[],
    leaf: (
      point: AutoMovieVector3Tuple,
    ) => IAutoMovieContourLoftCurves64.ILeaf | undefined,
    register: (ring: R, knot: IAutoMovieContourLoftCurves64.IKnot) => void,
    toleranceMm: number,
  ): IAutoMovieRefineContourInteractions64.IResult {
    return implementation.refineContourInteractions64<R>(
      rings,
      selection,
      leaf,
      register,
      toleranceMm,
    );
  }

  /**
   * Approximate the isolated roots of four finite scalar cubic Bernstein
   * coefficients on [0,1]. Critical points partition sign-monotone intervals;
   * near-zero values use `roundingBound(15, ...q)` matching de Casteljau
   * rounding noise, strict sign-changing intervals refine via bracketed Newton,
   * and consecutive near-zero critical cuts collapse to the minimum-residual
   * cut. The identically zero polynomial returns no discrete roots. These are
   * binary64 construction rules, not interval certificates.
   */
  export function rootsCubicBernstein64(q: readonly number[]): number[] {
    return implementation.rootsCubicBernstein64(q);
  }

  /**
   * Sample one declared closed polynomial without leaking a local refusal
   * downstream. An admitted curve retains its exact name and complete phase
   * period. A failed millimetre cubic retains its actual dense first endpoint
   * as construction only; an absent or untrusted physical endpoint produces
   * empty construction. Failed metadata is never evaluated again to obtain a
   * period or geometry.
   */
  export function sampleContourRing64(
    curve: IAutoMovieCubicBezierCurve64,
    toleranceMm: number,
  ): IAutoMovieSampleContourRing64.IResult {
    return implementation.sampleContourRing64(curve, toleranceMm);
  }

  /**
   * Split a retained source restriction at its declared interior phase and
   * repartition both children under the same finite-segment chord bound. A
   * parent's bound need not hold against a child's different chord, even for a
   * straight geometric trace. The shared point is the Bernstein split endpoint,
   * never its proxy chord point. Ancestry depth and phase limits are inherited
   * without resetting subdivision. Already qualified explicit children need no
   * additional adaptive work, even if their exact restriction increases
   * ancestry beyond the adaptive depth limit.
   */
  export function splitContourLeaf64(
    source: IAutoMovieContourLoftCurves64.ILeaf,
    phase: number,
    toleranceMm: number,
  ): IAutoMovieSplitContourLeaf64.IResult {
    return implementation.splitContourLeaf64(source, phase, toleranceMm);
  }

  /**
   * Materialize the original contour kernel into its existing memory result.
   * Source-free coefficients and declared incidence retain their original
   * ordering. Normals use the original face/corner reduction, with no
   * source-normal fallback.
   */
  export function tessellateContourLoft64(
    input: IAutoMovieContourLoft64,
  ): IAutoMovieContourLoft64.IResult {
    return implementation.tessellateContourLoft64(input);
  }

  /** Realize a contour loft and retain independent tiled sections and curves. */
  export function realizeContourLoft64(
    input: IAutoMovieContourLoft64,
  ): IAutoMovieResult<
    IAutoMovieContourLoft64.IResult,
    IAutoMovieGeometryError,
    IAutoMovieContourLoft64.IResult | null
  > {
    return implementation.realizeContourLoft64(input);
  }

  /**
   * Build indexed strips from saved millimetre rings and their walks.
   *
   * Require increasing Y stations and positive XZ winding. A walk advances
   * both rings once. Publish geometry in metres and face areas in square
   * millimetres.
   *
   * Omit a face only where its published corners are collinear or its area
   * overflows, and retain every other face with incidence diagnostics.
   * Unresolved normals are zero.
   *
   * @throws Error for invalid rings or walks, or if a pair's retained areas
   *   overflow when summed.
   */
  export function tessellateContourPath64(
    input: IAutoMovieTessellateContourPath64.IInput,
  ): IAutoMovieTessellateContourPath64.IResult {
    return implementation.tessellateContourPath64(input);
  }

  /**
   * Emit a periodic triangle strip between two area-spanning walks.
   *
   * Choose the first seam on its exterior and the second at its nearest
   * existing knot. Among fixed-seam candidates the search minimizes total
   * triangle area. Separate identities can distinguish the two sides of a
   * doubled branch slit. The observer reports sheet qualification independently
   * from emitted geometry. If no candidate qualifies, finite positive-area
   * tiles can remain available with diagnostics. Slit identities remain
   * separate even when their points coincide.
   *
   * @param maxSolves Budget for distinct path solves, including the first.
   *   The default is the number of states in the four-state walk table.
   *   On exhaustion the minimum-area candidate is unqualified and the
   *   observer distinguishes the limit from proof that no strip qualifies.
   */
  export function tessellateContourStrip64(
    rawA: AutoMovieVector3Tuple[],
    rawB: AutoMovieVector3Tuple[],
    emit: (
      a: AutoMovieVector3Tuple,
      b: AutoMovieVector3Tuple,
      c: AutoMovieVector3Tuple,
    ) => void,
    identity?: (point: AutoMovieVector3Tuple) => string | undefined,
    observe?: (observation: IAutoMovieObservation) => void,
    maxSolves?: number,
  ): void {
    return implementation.tessellateContourStrip64(
      rawA,
      rawB,
      emit,
      identity,
      observe,
      maxSolves,
    );
  }

  /**
   * Tessellate a fixed parametric atlas using shared canonical boundary
   * samples.
   *
   * Supply positive integer lattice counts or a positive deviation in
   * millimetres for each direction. Supply uniform second partial and point
   * error bounds to enclose the deviation of published faces. Without these
   * bounds chord and twist samples can miss features
   * inside a cell. A chart whose minimum grid exceeds the vertex budget adds
   * no boundary requests. Supply chart positions and first partials in
   * millimetres and directed edges in bottom, right, top and left order.
   * Output positions use metres. Nonlinear restrictions supply
   * paired parameterize and localize callbacks. Chart requests keep their exact
   * phase keys and original local addresses.
   *
   * A callback failure omits its chart and releases its partial output and
   * vertex budget. Boundary planning discards requests supplied only by failed
   * charts. A conflict between finite boundary points omits the incident
   * charts. Shared positions can carry separate chart normal fans. An authored
   * finite limiting normal can resolve a zero cross product and is counted
   * separately. Keep chart and boundary owners immutable during the call.
   */
  export function tessellateParametricAtlas64(
    props: IAutoMovieTessellateParametricAtlas64.IProps,
  ): IAutoMovieTessellateParametricAtlas64.IResult {
    return implementation.tessellateParametricAtlas64(props);
  }

  /**
   * Triangulate a parameter rectangle using its existing perimeter samples
   * only. The immutable perimeter starts at the bottom-left corner and
   * traverses bottom, right, top and left counterclockwise. Each side is
   * monotone and includes its corners. Equal numeric coordinates may carry
   * distinct authoritative samples; their perimeter order and object references
   * remain intact.
   *
   * A monotone zipper joins the bottom and top chains. Additional left and
   * right samples split their owning exterior triangle edge. No analytic
   * cell-center point is introduced. Matching bottom/top u samples therefore
   * retain vertical fiber edges, including when those fibers have side
   * subdivisions. For identical translated curves this preserves extruded
   * polygon face planes in exact arithmetic. Unequal boundary sample sets and
   * arbitrary curved fields have no normal-error guarantee. The caller retains
   * its field approximation and arithmetic diagnostics. Zero-area parameter
   * triangles remain for the caller to count and omit.
   */
  export function triangulateParameterCell64<T>(
    boundary: readonly T[],
    coordinates: (point: T) => readonly [number, number],
  ): [T, T, T][] {
    return implementation.triangulateParameterCell64<T>(boundary, coordinates);
  }

  /**
   * Tessellate complete bicubic patches with explicit shared control
   * identities. Sixteen controls are row-major: v rows, u columns, all in
   * millimetres. Matching four-ID boundary tuples, including reversals, own one
   * edge; matching endpoint control IDs own one corner. Different IDs at equal
   * positions stay separate. Output positions are metres, indices are
   * append-only global indices from vertexOffset, and a chunk may reference
   * earlier vertices. Inputs remain immutable until completion. Optional
   * triangle-corner parameters retain each accepted triangle's actual chart
   * coordinates independently of shared render vertices and normal fans. They
   * follow emitted triangle order, including after local omissions.
   *
   * Exact Bernstein restrictions refine each unit cell using the same-parameter
   * Taylor bound Muu/8+Muv/4+Mvv/8. Second-partial coefficient norms bound
   * these derivatives. The bound is rounded upward and includes the rounding of
   * the halvings and of the published corners, so a tolerance below that
   * rounding ends at the cell budget. Every incident patch registers boundary
   * requests before emission. Line registries add hanging corners to
   * parameter-boundary triangulations without a global grid. Bottom/top chains
   * are zipped before exterior hanging edges are split, using their existing
   * samples rather than an analytic cell-center vertex. Matching translated
   * boundary polygons retain station-parallel face planes in exact arithmetic.
   * Unequal samples and general fields acquire no normal-error bound. Source
   * fidelity, immersion, orientability and absence of intersections are
   * unproved.
   *
   * MaxCells bounds allocated leaf slots across the atlas. A cell needing
   * refinement after the budget is exhausted follows cellBudgetPolicy: the
   * strict default leaves an explicit gap, while retain-coarse emits that
   * existing leaf once with its actual error estimate and
   * approximationQualified=false. A split parent is never retained with its
   * children. All retained leaves enter the same edge-request union, so coarse
   * budget retention does not bypass boundary conformity. Four-ID edges
   * share the first retained incident patch's normal. Explicit canonical
   * bindings instead construct the edge coefficients before bounds, union exact
   * dyadic phase requests and alias hanging corners by declared endpoints.
   * Distinct exact phases retain separate identities even when their binary64
   * views coincide; zero-area triangles remain counted omissions. An inverse
   * that cannot represent an interior coordinate omits that request with a
   * local diagnostic, preserving other requests and patches without welding or
   * altering coefficients. Optional coefficient retention copies the actual
   * post-binding root grids into the terminal summary and streamed chunks in
   * mm. Omission or false allocates no snapshot and leaves emitted geometry
   * unchanged. A prepared grid can exist for an omitted region; the public
   * realizer separately filters snapshots to retained triangle owners. Position
   * owners are independent of render normal fans, preserving both crease banks'
   * analytic normals without averaging. This establishes no G1 certificate.
   * Canonical endpoint values must agree exactly across declared corner
   * aliases. Conflicting classes omit only their incident patches with explicit
   * diagnostics. Consistent bindings construct the shared corner in every
   * incident chart before derivative bounds, including charts that retain an
   * unbound side at that corner. Complete edge tuples consume that same
   * constructed edge, including reversal. Equivalent nets under different
   * authoritative intervals retain finite geometry with an explicit
   * inter-authority polygon-conformity limitation. Exact zero or nonfinite
   * normals remain zero with counts; finite positive-area geometry survives
   * normal qualifications. Malformed global policy, retention flags or
   * coefficient registry addresses throw before the first chunk.
   */
  export function tessellateBicubicAtlas64(
    input: IAutoMovieBicubicAtlasTessellation64.IInput,
  ): Generator<
    IAutoMovieBicubicAtlasTessellation64.IChunk,
    IAutoMovieBicubicAtlasTessellation64.ISummary,
    void
  > {
    return implementation.tessellateBicubicAtlas64(input);
  }

  /**
   * Stream a conforming open mesh of the local linear physical Hermite field.
   * Input paths are complete millimetre cubic curves with common normalized
   * phase; their direction and ordinary-run graph authority are supplied by the
   * caller. Positions/construction are published in metres. Indices are global,
   * beginning at vertexOffset, and may reference vertices published in earlier
   * chunks of this run. Every shared station uses the same actual vertex index
   * and authoritative source jet.
   *
   * Exact tensor restrictions are refined until Muu/8+Muv/4+Mvv/8 <=
   * toleranceMm, using maxima of Bernstein second-derivative coefficient norms
   * on each local unit cell. Taylor's formula and barycentric coordinate
   * variances <=1/4 bound the same-parameter affine error of each parameter
   * triangle. The bound is rounded upward and includes the rounding of the
   * halvings and of the published corners. It concerns the new Hermite field,
   * not source-surface distance, monotonicity or injectivity, and not the
   * rounding of the field's own cell controls. Bottom/top boundary chains are
   * zipped and exterior hanging edges subdivided using existing samples only.
   * Identical translated polygons with matching phase samples retain
   * station-parallel face planes; general normal error is unbounded.
   *
   * Corners use right-sided analytic normals (u=1 left-sided); unresolved
   * normals remain zero with diagnostics. Zero-area triangles are counted and
   * omitted. Resource limits or unresolved interval arithmetic leave a
   * diagnostic gap while other intervals survive. Input admission failures
   * reject the run. Ruled station interpolation is C0 only and chooses right
   * incident station normals, with the final station left-sided. Quadratic mode
   * C1 requires same-chart C1 input paths; crease/G1 input does not acquire
   * parametric C1 from station interpolation.
   */
  export function tessellateLocalHermite64(
    input: IAutoMovieLocalHermiteStream64.IInput,
  ): Generator<
    IAutoMovieLocalHermiteStream64.IChunk,
    IAutoMovieLocalHermiteStream64.ISummary,
    void
  > {
    return implementation.tessellateLocalHermite64(input);
  }
}

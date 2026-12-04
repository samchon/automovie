import type {
  IAutoMovieBodyMomentum,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsTypes } from "../kinematics/AutoMovieEngineKinematicsTypes";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalInertiaTensor } from "../physics/AutoMovieEnginePhysicalInertiaTensor";
import { AutoMovieEnginePhysics } from "../physics/AutoMovieEnginePhysics";
import type { IPreparedPhysicalInertiaFactor } from "../internal/physical-inertia/IPreparedPhysicalInertiaFactor";
import { preparePhysicalInertiaFactor } from "../internal/physical-inertia/preparePhysicalInertiaFactor";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import { AutoMovieEngineMotionTrajectory } from "./AutoMovieEngineMotionTrajectory";
import { AutoMovieEngineMotionTrajectoryFailure } from "./AutoMovieEngineMotionTrajectoryFailure";
import { AirborneMomentumDefect } from "./internal/airborne/AirborneMomentumDefect";
import { AirborneShapeHistory } from "./internal/airborne/AirborneShapeHistory";
import { AirborneShapeInertia } from "../internal/airborne-motion/AirborneShapeInertia";
import { AirborneShapeReduction } from "./internal/airborne/AirborneShapeReduction";
import type { IAirborneOwnedInstant } from "../internal/airborne-motion/IAirborneOwnedInstant";
import { airborneInstantFactor } from "../internal/airborne-motion/airborneInstantFactor";
import { constantAirborneFactor } from "./internal/airborne/constantAirborneFactor";
import { isNativeAirborneHistory } from "../internal/airborne-motion/isNativeAirborneHistory";
import { prepareAirborneRotationFlight } from "../internal/airborne-motion/prepareAirborneRotationFlight";
import { solveAirborneInvariant } from "./internal/solveAirborneInvariant";
import { tabulateAirborneShapeKnots } from "./internal/tabulateAirborneShapeKnots";

/**
 * A body's root orientation in torque-free flight. Its whole-body angular
 * momentum `L` about the centre of mass stays constant, so the root turns at
 * `w = I⁻¹ (Rᵀ L - h)` for the shape's composite inertia `I` and the bones'
 * momentum `h` relative to the root: the multibody balance of Yeadon, Atha and
 * Hales 1990 ("The simulation of aerial movement IV", J. Biomech. 23(1)).
 * Build a shape history once, then {@link integrate} the flight and read it by
 * time.
 */
export namespace AutoMovieEngineMotionAirborneRotation {
  /** Half-interval of the shape central difference, seconds. */
  export const DELTA: number = 1e-3;

  /** A mass model a history reads: a resolved one or a prepared one. */
  export type IMassModel =
    | IAutoMovieResolveCenterOfMass.IModel
    | AutoMovieEngineKinematics.IPreparedMassModel;

  /**
   * The resolved bones of a shape at a second, in the root's own frame.
   *
   * @param t The second.
   * @returns Each bone's resolved transform.
   */
  export type IShape = (t: number) => IAutoMovieResolvedBones;

  /**
   * The bones' simultaneous rates at a second, used in place of the central
   * difference: origin metres per second and angular radians per second.
   *
   * @param t The second.
   * @param bones The shape's bones at that second.
   * @returns Each bone's rates, or undefined to keep the central difference.
   */
  export type IRates = (
    t: number,
    bones: IAutoMovieResolvedBones,
  ) =>
    | readonly (AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate | undefined)[]
    | undefined;

  /** The uniform knots a tabulated history reads its shape at. */
  export interface ITabulatedSpan {
    /** The first second. */
    start: number;

    /** The last second. */
    end: number;

    /** The largest knot spacing, seconds. */
    step: number;

    /**
     * The most a mass part may turn across one interval, radians; an interval
     * that turns more is subdivided. Absent, none is.
     */
    turn?: number;
  }

  /**
   * Prepare the history of a shape held fixed over its span, from a copied rig
   * and fully resolved bones: one inertia and zero relative momentum.
   *
   * @param model The mass model.
   * @param skeleton The rig, copied.
   * @param source The fixed bones, copied.
   * @param span The seconds it holds over; unbounded when absent.
   * @returns The history, or undefined when the bones cannot be held fixed;
   *   use {@link prepareHistory} then. Each read copies the prepared inertia
   *   and returns zero relative angular momentum.
   */
  export function prepareFixed(
    model: IMassModel,
    skeleton: IAutoMovieSkeleton,
    source: IAutoMovieResolvedBones,
    span?: IAutoMovieIntegrateAirborneRotation.IHistorySpan,
  ): IAutoMovieIntegrateAirborneRotation.IHistory | undefined {
    if (span !== undefined && span.end <= span.start)
      throw new Error("A constant airborne shape needs an increasing span");
    const rig: IAutoMovieSkeleton = structuredClone(skeleton);
    const bones: IAutoMovieResolvedBones = source.map(
      (
        bone: IAutoMovieResolvedBone | undefined,
      ): IAutoMovieResolvedBone | undefined => structuredClone(bone),
    );
    const local: readonly (IAutoMovieVector3 | undefined)[] = bones.map(
      (
        bone: IAutoMovieResolvedBone | undefined,
      ): IAutoMovieVector3 | undefined =>
        bone === undefined ? undefined : { x: 0, y: 0, z: 0 },
    );
    const rates: ReturnType<
      ReturnType<typeof AutoMovieEngineKinematics.prepareResolveAutoMovieBoneRates>
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieBoneRates(
      AutoMovieEngineKinematics.indexSkeletonTopology(rig),
    )(bones, local, {
      position: { x: 0, y: 0, z: 0 },
      linear: { x: 0, y: 0, z: 0 },
      angular: { x: 0, y: 0, z: 0 },
    });
    if (rates === undefined) return undefined;

    // Bones that lack a mass-bearing one prove no fixed shape: the rates skip an
    // absent subtree without refusing it, so completeness is read here, before
    // the mass model would throw for the bone it cannot pose.
    const reduction: AirborneShapeReduction.IReduction =
      AirborneShapeReduction.prepareAirborneShapeReduction(model);
    for (const bone of reduction.bones)
      if (rates[AutoMovieEngineBoneIndex[bone]] === undefined) return undefined;
    const posed: AutoMovieEngineKinematics.IPosedBody = reduction.pose(bones);
    const matrix: number[][] = reduction.tensor(posed);
    reduction.admit(matrix);
    const momentum: IAutoMovieBodyMomentum = reduction.rates(
      posed,
      bones,
      rates,
    );
    if (
      !(
        momentum.angular.x === 0 &&
        momentum.angular.y === 0 &&
        momentum.angular.z === 0
      )
    )
      return undefined;
    const factor: IPreparedPhysicalInertiaFactor | null =
      preparePhysicalInertiaFactor(matrix);
    const inertia: IAutoMoviePrincipalTensorFrame =
      AutoMovieEnginePhysics.physicalPrincipalAxes(matrix);
    return constantAirborneFactor.declareConstantAirborneFactor(
      (): IAirborneOwnedInstant => ({
        factor: factor ?? undefined,
        inertia: {
          moments: { ...inertia.moments },
          rotation: { ...inertia.rotation },
        },
        relative: { x: 0, y: 0, z: 0 },
      }),
      factor,
      span,
    );
  }

  /**
   * A shape's history: at each second, the composite inertia of the posed bones
   * and the relative momentum from the bones `DELTA` either side, second order in
   * `DELTA` for a sufficiently smooth shape. Each reduction poses the parts
   * once, sharing their transformed centres with the mass-weighted centre. The
   * two fixed boundary stencils are read at preparation.
   *
   * Given the flight's span, the three-point stencil slides up to its boundary
   * and then stays inside it. At a requested instant `t` away from the stencil's
   * centre `s`, its central momentum is corrected by `(t-s)/δ` times the
   * difference of its right and left half-interval momenta: the derivative of a
   * quadratic interpolant, second order in `δ` for smooth trajectories (Fornberg
   * 1988, Mathematics of Computation 51:699-706). Its weights and nodes are
   * continuous at the centred switch. For continuous interval momenta this adds
   * no switch-induced value jump. An actual shape jump at a boundary can
   * propagate through this stencil.
   *
   * @param model The body's unchanged mass model, or a prepared copy of it.
   * @param shape The posed bones at a second, in the root's own frame (the root
   * at the origin, unturned): the composed shape without the flight's rotation.
   * Pure, and read up to `DELTA` outside the flight, or up to `2 DELTA` inside
   * it at its ends when `span` is given.
   * @param span The flight's take-off and touchdown, seconds; the shape is read
   * across them when absent.
   * @returns The history.
   */
  export function prepareHistory(
    model: IMassModel,
    shape: IShape,
    span?: IAutoMovieIntegrateAirborneRotation.IHistorySpan,
  ): IAutoMovieIntegrateAirborneRotation.IHistory {
    return AirborneShapeHistory.prepareAirborneShapeHistory(
      model,
      shape,
      AutoMovieEngineMotionAirborneRotation.DELTA,
      span,
    );
  }

  /**
   * Build a history from actual simultaneous bone rates where the explicit
   * producer supplies them; unsupported instants retain the original millisecond
   * stencil. The producer takes the shape evaluation at the requested instant
   * and derives rates for those root-frame bones under unchanged model and
   * curve prerequisites.
   */
  export function prepareRated(
    model: IMassModel,
    shape: IShape,
    analytic: IRates,
    span?: IAutoMovieIntegrateAirborneRotation.IHistorySpan,
  ): IAutoMovieIntegrateAirborneRotation.IHistory {
    return AirborneShapeHistory.prepareAirborneShapeHistory(
      model,
      shape,
      AutoMovieEngineMotionAirborneRotation.DELTA,
      span,
      analytic,
    );
  }

  /**
   * A shape history tabulated once on uniform knots and interpolated: the
   * composite inertia and the relative angular momentum of a flight's shape,
   * which depend on time alone and not on the flight's unknown momentum or
   * attitude, read from the shape at the knots only.
   *
   * The span first receives uniform knots at approximately the requested maximum
   * step, allowing for floating-point rounding. With at least four uniform
   * intervals and a finite turn bound, intervals whose sampled endpoint frames
   * exceed that bound are subdivided until each adjacent sampled pair meets it.
   * Rotation hidden between accepted samples is outside this bound. The shape is
   * read once per knot. Inertia is computed about each shape's centre of mass.
   * Relative momentum uses orbital and spin rates from the five-point Fornberg
   * derivative on the final grid, with second-order two-pose differences and
   * extrapolation for a short uniform grid.
   *
   * Hermite interpolation uses derivatives from the same grid. If either Bézier
   * control attached to a knot is unsuitable for positive-definite interpolation,
   * the tensor's slope at that knot becomes zero on both sides. This preserves a
   * continuous first derivative. Relative momentum keeps its original slopes.
   * Queries outside the span hold an endpoint.
   *
   * The table is built at preparation. A shape whose own period is
   * the step (a pose track on that grid) loses nothing finer than its knots; a
   * shape with detail between knots is smoothed to them, which is the caller's
   * choice of `step`.
   *
   * @param model The body's unchanged mass model, or a prepared copy of it.
   * @param shape The posed bones at a second, in the root's own frame (the root
   * at the origin, unturned). Pure; read at the knots only, all inside the
   * span.
   * @param span The flight's take-off and touchdown, seconds, the greatest
   * uniform knot spacing, seconds, and optionally the sampled shortest-arc turn
   * limit in radians for grids with at least four uniform intervals (omitted,
   * no refinement).
   * @param uniformCentre Optional consumer of each uniform knot index and a fresh
   * copy of its reduced root-frame centre in metres. Refined knots do not
   * supply playback centres.
   * @returns The history.
   * For a span that is not increasing, a step that is not positive, a turn
   * bound that is not positive, or a knot whose tensor has no positive scale, or a grid
   * that exceeds timestamp precision or table capacity.
   */
  export function prepareTabulated(
    model: IMassModel,
    shape: IShape,
    span: ITabulatedSpan,
    uniformCentre?: (index: number, centre: IAutoMovieVector3) => void,
  ): IAutoMovieIntegrateAirborneRotation.IHistory {
    const { start, end, step }: ITabulatedSpan = span;
    if (end <= start)
      throw new Error("A tabulated shape history needs an increasing span");
    if (step <= 0)
      throw new Error("A tabulated shape history needs a positive step");
    const reduction: AirborneShapeReduction.IReduction =
      AirborneShapeReduction.prepareAirborneShapeReduction(model);

    // The fewest equal intervals no longer than the step; the subtraction
    // keeps a span that is a whole number of steps, up to the rounding of the
    // division, at that number.
    const intervals: number = Math.max(
      1,
      Math.ceil((end - start) / step - 1e-9),
    );
    if (intervals >= TABLE_KNOTS)
      throw new Error("A tabulated shape history step needs too many knots");
    const turn: number = span.turn ?? Infinity;
    if (turn <= 0)
      throw new Error("A tabulated shape history needs a positive turn bound");

    const { times, knots }: tabulateAirborneShapeKnots.IKnots = tabulateAirborneShapeKnots(
      { start, end, intervals, turn },
      TABLE_KNOTS,
      (
        t: number,
        uniformIndex?: number,
      ): AutoMovieEngineKinematics.IPosedBody => {
        const posed: AutoMovieEngineKinematics.IPosedBody = reduction.pose(
          shape(t),
        );
        if (uniformCentre !== undefined && uniformIndex !== undefined)
          uniformCentre(uniformIndex, { ...posed.centre });
        return posed;
      },
    );
    const last: number = knots.length - 1;

    const values: Float64Array = new Float64Array(TABLE_WIDTH * knots.length);
    for (let k: number = 0; k <= last; ++k) {
      const matrix: number[][] = reduction.tensor(knots[k]!);
      reduction.admit(matrix);
      const row: number = TABLE_WIDTH * k;
      values[row] = matrix[0]![0]!;
      values[row + 1] = matrix[1]![1]!;
      values[row + 2] = matrix[2]![2]!;
      values[row + 3] = (matrix[0]![1]! + matrix[1]![0]!) / 2;
      values[row + 4] = (matrix[0]![2]! + matrix[2]![0]!) / 2;
      values[row + 5] = (matrix[1]![2]! + matrix[2]![1]!) / 2;
    }

    // A knot's relative momentum. With four intervals or more, its point value
    // from the knots about it to fourth order (`preparePointMomentum`): the
    // interval readings are the chords of each part's path (a part turning
    // through an angle over the step reads its orbital momentum short by the
    // angle squared over six, a thigh tucking at 1/120 s by several percent),
    // and a knot's mean of two of them is second order too. With fewer
    // intervals, the second-order readings of the intervals.
    const stencils: IStencil[] =
      last < 4 ? [] : times.map(prepareDerivativeWeights(times));
    const momentumAt: (k: number) => IAutoMovieVector3 =
      last < 4
        ? prepareMeanMomentum(
            times
              .slice(1)
              .map(
                (time: number, k: number): IAutoMovieVector3 =>
                  reduction.between(knots[k]!, knots[k + 1]!, time - times[k]!)
                    .angular,
              ),
            last,
          )
        : preparePointMomentum(knots, stencils);
    for (let k: number = 0; k <= last; ++k) {
      const momentum: IAutoMovieVector3 = momentumAt(k);
      const row: number = TABLE_WIDTH * k + 6;
      values[row] = momentum.x;
      values[row + 1] = momentum.y;
      values[row + 2] = momentum.z;
    }

    // Slopes per second: with five knots or more, the fourth-order derivative
    // over the five knots about each (`prepareDerivativeWeights`), so the
    // Hermite interpolant keeps the knots' fourth order; with fewer, the
    // second-order central and three-point one-sided differences of the uniform
    // knots, and the chord with a single interval.
    const slopes: Float64Array = new Float64Array(values.length);
    for (let k: number = 0; k <= last; ++k) {
      const stencil: IStencil | undefined = stencils[k];
      const row: number = TABLE_WIDTH * k;
      for (let i: number = row; i < row + TABLE_WIDTH; ++i) {
        if (stencil !== undefined) {
          let sum: number = 0;
          for (let j: number = 0; j < stencil.weights.length; ++j)
            sum +=
              stencil.weights[j]! *
              values[i + TABLE_WIDTH * (stencil.start + j - k)]!;
          slopes[i] = sum;
          continue;
        }
        const h: number = times[1]! - times[0]!;
        const here: number = values[i]!;
        const before: number = values[i - TABLE_WIDTH]!;
        const after: number = values[i + TABLE_WIDTH]!;
        slopes[i] =
          last === 1
            ? k === 0
              ? (after - here) / h
              : (here - before) / h
            : k === 0
              ? (-3 * here + 4 * after - values[i + 2 * TABLE_WIDTH]!) / (2 * h)
              : k === last
                ? (3 * here - 4 * before + values[i - 2 * TABLE_WIDTH]!) /
                  (2 * h)
                : (after - before) / (2 * h);
      }
    }
    // Hermite's interior Bézier controls are the endpoint values displaced by
    // one third of the interval times the signed endpoint derivative.
    for (let k: number = 0; k <= last; ++k) {
      const row: number = TABLE_WIDTH * k;
      const before: number = k === 0 ? 0 : (times[k - 1]! - times[k]!) / 3;
      const after: number = k === last ? 0 : (times[k + 1]! - times[k]!) / 3;
      if (
        (k > 0 &&
          preparePhysicalInertiaFactor(
            symmetricTensor(
              (i: number): number =>
                values[row + i]! + before * slopes[row + i]!,
            ),
          ) === null) ||
        (k < last &&
          preparePhysicalInertiaFactor(
            symmetricTensor(
              (i: number): number => values[row + i]! + after * slopes[row + i]!,
            ),
          ) === null)
      )
        slopes.fill(0, row, row + 6);
    }
    const segments: ((t: number) => IAirborneOwnedInstant)[] = [];
    for (let k: number = 0; k < last; ++k)
      segments.push(prepareTableSegment(times, values, slopes, k));
    const segmentOf: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        times.length,
        (index: number): number => times[index]!,
        "next",
      );
    return Object.assign(
      (t: number): IAirborneOwnedInstant => {
        const held: number = Math.min(end, Math.max(start, t));
        return segments[segmentOf(held)]!(held);
      },
      { native: true as const },
    );
  }

  /**
   * Prepare the root's angular velocity under a momentum.
   *
   * @param momentum The whole-body angular momentum in the root frame, kg m²/s.
   * @returns The reader of a shape instant, its inertia and relative momentum:
   *   the root's angular velocity, radians per second.
   */
  export function prepareRate(
    momentum: IAutoMovieVector3,
  ): (
    instant: IAutoMovieIntegrateAirborneRotation.IInstant,
  ) => IAutoMovieVector3 {
    const carriedMomentum: IAutoMovieVector3 =
      AutoMovieEngineVector3.copy(momentum);
    return (
      instant: IAutoMovieIntegrateAirborneRotation.IInstant,
    ): IAutoMovieVector3 => {
      const factor: IPreparedPhysicalInertiaFactor | undefined =
        airborneInstantFactor(instant);
      const carried: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        carriedMomentum,
        instant.relative,
      );
      return factor === undefined
        ? prepareInverseTensor(instant.inertia)(carried)
        : factor.solve(carried);
    };
  }

  /**
   * The root orientation of a body in flight, from its angular momentum about the
   * centre of mass, constant while nothing touches it, and the shape the body
   * takes at each instant (#3426).
   *
   * A multi-segment body in torque-free flight keeps its whole-body angular
   * momentum `L` about the centre of mass. Split into the root's own rotation and
   * the segments' motion relative to the root, `L = R (I_b w_b + h_b)`, with `R`
   * the root's orientation, `I_b` the composite inertia about the centre in the
   * root's frame, `w_b` the root's angular velocity in that frame and `h_b` the
   * angular momentum of the segments' motion relative to the root, so the root
   * turns at `w_b = I_b⁻¹ (Rᵀ L - h_b)`: the angular momentum balance of a
   * multibody, the model #3416 attributes to Yeadon, Atha and Hales 1990 ("The
   * simulation of aerial movement IV", J Biomech 23(1)) and Yeadon 1993 ("The
   * biomechanics of twisting somersaults", J Sports Sci 11), neither yet read at
   * the source. `I_b` and `h_b` come from the shape's history
   * (`IntegrateAirborneRotationImplementation.history`), and the orientation is
   * integrated by the engine's trajectory integrator on its quaternion block
   * (`integrateMotionTrajectory`), so the result is a value read by time,
   * independent of the times read.
   *
   * The centre of mass is not integrated: in flight it follows the parabola the
   * take-off gives in closed form, and a caller places the root so the shape's
   * centre, turned by `orientation`, lies on it. The shape's bones are in the
   * root's own frame (root at the origin, unturned), so the result does not
   * depend on where in the world or at which heading the flight happens.
   * Requested momentum variations are integrated alongside it as body-frame
   * rotation tangents: the forward sensitivity equations `s' = f_y s + f_p`
   * (SUNDIALS CVODES,
   * https://sundials.readthedocs.io/en/latest/cvodes/Mathematics_link.html).
   * Their 3-by-k same-unit matrix uses a Frobenius error block, independently of
   * the orientation's original three-component RMS. Taking the larger normalized
   * error keeps the physical orientation budget unchanged. For zero absolute
   * tolerance this block is invariant under orthogonal body or parameter-basis
   * changes and a common parameter-unit rescaling. Independent rescaling of
   * different columns has no such guarantee. The embedded local estimate does not
   * certify a global Jacobian error or Newton convergence. An explicit
   * momentumTolerance additionally controls sampled dense angular momentum
   * directly in kg m²/s, independently of the orientation's RMS. A
   * constructor-proved constant history may instead use its supported exact
   * commuting solution. Unsupported controls and derivative requests retain the
   * numerical integrator, including explicit dense physical admission.
   * @param props The shape's history, the flight and the momentum.
   * @returns The flight's orientation, read by time.
   * For an invalid failure scope or error budget, a refused
   * trajectory interval or step, or a shape/history reduction failure.
   */
  export function prepareIntegrate(
    props: IAutoMovieIntegrateAirborneRotation.IProps,
  ): IAutoMovieIntegrateAirborneRotation.IFlight {
    const { history, momentum } = props;
    const requestedScope: symbol | undefined = props.errorScope;
    const errorScope: symbol = requestedScope ?? Symbol("airborne trajectory");
    const variations: readonly IAutoMovieVector3[] = props.variations ?? [];
    if (props.momentumTolerance !== undefined && props.tolerance === undefined)
      throw new Error(
        "Airborne momentum error control requires adaptive integration",
      );

    // Native construction alone is insufficient: the exact solver additionally
    // requires its history owner's whole-curve constant proof. Unsupported
    // controls, tangents and physical classes keep the original numeric path.
    if (isNativeAirborneHistory(history)) {
      const invariant: IAutoMovieIntegrateAirborneRotation.IFlight | undefined =
        solveAirborneInvariant(props);
      if (invariant !== undefined) return invariant;
    }

    // Sensitivities guide Newton but do not feed the physical orientation.
    // A same-unit matrix block controls their Frobenius error independently;
    // the maximum with q's original RMS can never dilute its physical budget.
    const tolerance:
      | IAutoMovieIntegrateMotionTrajectory.ITolerance
      | undefined =
      props.tolerance === undefined
        ? undefined
        : {
            ...props.tolerance,
            blocks: variations.length === 0 ? [] : [3 * variations.length],
          };
    let trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory;
    try {
      trajectory = AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
        f: (
          t: number,
          x: readonly number[],
          q: IAutoMovieQuaternion | null,
        ): IAutoMovieIntegrateMotionTrajectory.IRate => {
          const instant: IAutoMovieIntegrateAirborneRotation.IInstant =
            history(t);
          const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
            q!,
          );
          const carried: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(back, momentum);

          // Owned unobserved tensors need no principal axes. A public or foreign
          // instant keeps its original mutable-principal semantics.
          const factor: IPreparedPhysicalInertiaFactor | undefined =
            airborneInstantFactor(instant);
          const solve: (vector: IAutoMovieVector3) => IAutoMovieVector3 =
            factor === undefined
              ? prepareInverseTensor(instant.inertia)
              : factor.solve;
          const rootMomentum: IAutoMovieVector3 =
            AutoMovieEngineVector3.subtract(carried, instant.relative);
          const w: IAutoMovieVector3 = solve(rootMomentum);

          // Forward sensitivity, q(L + dL) = q(L) exp(eta / 2): differentiating
          // q' = q w / 2 gives eta' = -w x eta + I^-1((R^T L) x eta + R^T dL).
          const dx: number[] = [];
          for (let i: number = 0; i < variations.length; i++) {
            const offset: number = 3 * i;
            const etaX: number = x[offset]!;
            const etaY: number = x[offset + 1]!;
            const etaZ: number = x[offset + 2]!;
            const forcing: IAutoMovieVector3 =
              AutoMovieEngineQuaternion.rotateVector(back, variations[i]!);
            const tangentMomentum: IAutoMovieVector3 = {
              x: carried.y * etaZ - carried.z * etaY + forcing.x,
              y: carried.z * etaX - carried.x * etaZ + forcing.y,
              z: carried.x * etaY - carried.y * etaX + forcing.z,
            };
            const changed: IAutoMovieVector3 = solve(tangentMomentum);
            dx.push(
              changed.x - (w.y * etaZ - w.z * etaY),
              changed.y - (w.z * etaX - w.x * etaZ),
              changed.z - (w.x * etaY - w.y * etaX),
            );
          }
          return { dx, w };
        },
        x0: Array.from({ length: 3 * variations.length }, (): number => 0),
        q0: props.q0,
        start: props.start,
        end: props.end,
        h: props.h,
        tolerance,
        errorScope,
        partition: props.partition,
        rotationDefect:
          props.momentumTolerance === undefined
            ? undefined
            : AirborneMomentumDefect.prepareAirborneMomentumDefect(
                history,
                momentum,
                props.momentumTolerance,
              ),
      });
    } catch (error) {
      if (
        error instanceof AutoMovieEngineMotionTrajectoryFailure &&
        error.scope === errorScope
      )
        throw AirborneMomentumDefect.prepareFailure(
          history,
          momentum,
          props.momentumTolerance,
        )(error);
      throw error;
    }
    return prepareAirborneRotationFlight(trajectory, variations.length);
  }
}

/*
 * One interval of a built table: the cubic Hermite of nine scalars and their
 * slopes a knot.
 */
function prepareTableSegment(
  times: readonly number[],
  values: Float64Array,
  slopes: Float64Array,
  k: number,
): (t: number) => IAirborneOwnedInstant {
  const start: number = times[k]!;
  const duration: number = times[k + 1]! - start;
  const a: number = TABLE_WIDTH * k;
  const b: number = a + TABLE_WIDTH;
  return (t: number): IAirborneOwnedInstant => {
    const u: number = Math.min(1, Math.max(0, (t - start) / duration));

    // The cubic Hermite basis on the unit interval.
    const h00: number = (1 + 2 * u) * (1 - u) * (1 - u);
    const h10: number = u * (1 - u) * (1 - u) * duration;
    const h01: number = u * u * (3 - 2 * u);
    const h11: number = u * u * (u - 1) * duration;
    function y(i: number): number {
      return (
        h00 * values[a + i]! +
        h10 * slopes[a + i]! +
        h01 * values[b + i]! +
        h11 * slopes[b + i]!
      );
    }
    return AirborneShapeInertia(symmetricTensor(y), {
      x: y(6),
      y: y(7),
      z: y(8),
    });
  };
}

/*
 * Prepare the inverse of a composite tensor through its principal frame. The
 * first rotation returns an exclusively owned local vector, so dividing it in
 * place preserves each component's arithmetic without another record.
 */
function prepareInverseTensor(
  frame: IAutoMoviePrincipalTensorFrame,
): (vector: IAutoMovieVector3) => IAutoMovieVector3 {
  const { rotation, moments }: IAutoMoviePrincipalTensorFrame = frame;
  const back: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(rotation);
  return (vector: IAutoMovieVector3): IAutoMovieVector3 => {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      back,
      vector,
    );
    local.x /= moments.x;
    local.y /= moments.y;
    local.z /= moments.z;
    return AutoMovieEngineQuaternion.rotateVector(rotation, local);
  };
}

/*
 * Reconstruct a symmetric tensor from its packed diagonal and upper triangle.
 */
function symmetricTensor(y: (i: number) => number): number[][] {
  const xy: number = y(3);
  const xz: number = y(4);
  const yz: number = y(5);
  return [
    [y(0), xy, xz],
    [xy, y(1), yz],
    [xz, yz, y(2)],
  ];
}

/*
 * The fourth-order first-derivative weights at a knot over the five knots
 * nearest it (two either side inside, one-sided at the two knots nearest each
 * end), per second, for knots at any seconds: the weights of Fornberg's
 * recursion for arbitrary grids (Fornberg 1988, Mathematics of Computation
 * 51:699-706), which on uniform knots are the classical five-point ones.
 */
function prepareDerivativeWeights(
  times: readonly number[],
): (time: number, k: number) => IStencil {
  const last: number = times.length - 1;
  return (z: number, k: number): IStencil => {
    const start: number = Math.min(Math.max(0, k - 2), last - 4);
    const nodes: number[] = [];
    for (let j: number = 0; j < 5; ++j) nodes.push(times[start + j]!);

    // Fornberg's recursion for derivative orders 0 and 1 at `z`.
    const c: number[][] = nodes.map((): number[] => [0, 0]);
    let c1: number = 1;
    let c4: number = nodes[0]! - z;
    c[0]![0] = 1;
    for (let i: number = 1; i < 5; ++i) {
      const mn: number = Math.min(i, 1);
      let c2: number = 1;
      const c5: number = c4;
      c4 = nodes[i]! - z;
      for (let j: number = 0; j < i; ++j) {
        const c3: number = nodes[i]! - nodes[j]!;
        c2 *= c3;
        if (j === i - 1) {
          for (let m: number = mn; m >= 1; --m)
            c[i]![m] = (c1 * (m * c[i - 1]![m - 1]! - c5 * c[i - 1]![m]!)) / c2;
          c[i]![0] = (-c1 * c5 * c[i - 1]![0]!) / c2;
        }
        for (let m: number = mn; m >= 1; --m)
          c[j]![m] = (c4 * c[j]![m]! - m * c[j]![m - 1]!) / c3;
        c[j]![0] = (c4 * c[j]![0]!) / c3;
      }
      c1 = c2;
    }
    return { start, weights: c.map((row: number[]): number => row[1]!) };
  };
}

/*
 * The relative angular momentum about the centre at a knot, as a point value of
 * the fourth order in the step: each part's orbital momentum `m (c - C) x c'`
 * with its centre's velocity from the knots' derivative stencil
 * (`prepareDerivativeWeights`), and its spin `I w` with `w` the stencil applied to the
 * rotation vectors that carry the part's principal frame at the knot to its
 * frame at each neighbouring knot (`AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector` of `q_j
 * q_k^-1`): that vector is a smooth function of time whose derivative at the
 * knot is the angular velocity, so the stencil reads it to the same order. The
 * velocity of the centre drops out, as the parts' offsets from it sum to zero.
 */
function preparePointMomentum(
  knots: readonly AutoMovieEngineKinematics.IPosedBody[],
  stencils: readonly IStencil[],
): (k: number) => IAutoMovieVector3 {
  return (k: number): IAutoMovieVector3 => {
    const here: AutoMovieEngineKinematics.IPosedBody = knots[k]!;
    const { start, weights }: IStencil = stencils[k]!;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let i: number = 0; i < here.parts.length; i++) {
      const part: IAutoMovieCombinePhysicalMassProperties.IPart =
        here.parts[i]!;
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        part.inertiaRotation,
      );
      let vx: number = 0;
      let vy: number = 0;
      let vz: number = 0;
      let wx: number = 0;
      let wy: number = 0;
      let wz: number = 0;
      for (let j: number = 0; j < weights.length; ++j) {
        const weight: number = weights[j]!;
        const other: IAutoMovieCombinePhysicalMassProperties.IPart =
          knots[start + j]!.parts[i]!;
        vx += weight * other.centerOfMass.x;
        vy += weight * other.centerOfMass.y;
        vz += weight * other.centerOfMass.z;
        if (start + j === k) continue;
        const turn: IAutoMovieVector3 =
          AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
            AutoMovieEngineQuaternion.multiply(other.inertiaRotation, inverse),
          );
        wx += weight * turn.x;
        wy += weight * turn.y;
        wz += weight * turn.z;
      }
      const rx: number = part.centerOfMass.x - here.centre.x;
      const ry: number = part.centerOfMass.y - here.centre.y;
      const rz: number = part.centerOfMass.z - here.centre.z;
      const spin: IAutoMovieVector3 =
        AutoMovieEnginePhysicalInertiaTensor.prepareSpin(part)(
          part.inertiaRotation,
          {
            x: wx,
            y: wy,
            z: wz,
          },
        );
      x += (ry * vz - rz * vy) * part.mass + spin.x;
      y += (rz * vx - rx * vz) * part.mass + spin.y;
      z += (rx * vy - ry * vx) * part.mass + spin.z;
    }
    return { x, y, z };
  };
}

/*
 * A knot's relative momentum from the interval readings (`mids[c]` runs from
 * knot `c` to knot `c + 1`), second order, for fewer than four intervals: the
 * mean of the two either side inside, the linear extrapolation of the two
 * nearest at an end, or the one reading.
 */
function prepareMeanMomentum(
  mids: readonly IAutoMovieVector3[],
  intervals: number,
): (k: number) => IAutoMovieVector3 {
  return (k: number): IAutoMovieVector3 => {
    const inside: boolean = k > 0 && k < intervals;
    const near: IAutoMovieVector3 = mids[k === 0 ? 0 : k - 1]!;
    const far: IAutoMovieVector3 = inside
      ? mids[k]!
      : intervals === 1
        ? near
        : mids[k === 0 ? 1 : k - 2]!;
    const weight: number = inside ? 0.5 : -0.5;
    return {
      x: near.x + weight * (far.x - near.x),
      y: near.y + weight * (far.y - near.y),
      z: near.z + weight * (far.z - near.z),
    };
  };
}

/*
 * The nonuniform first-derivative weights at one knot: of the knots from
 * `start`, in order.
 */
interface IStencil {
  start: number;
  weights: readonly number[];
}

/*
 * Scalars tabulated a knot: six of the symmetric tensor, three of the relative
 * momentum.
 */
const TABLE_WIDTH: number = 9;

/*
 * Maximum knot count within the portable 32-bit packed array length.
 */
const TABLE_KNOTS: number = Math.floor(0xffff_ffff / TABLE_WIDTH);

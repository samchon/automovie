import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMomentum,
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
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { physicalInertiaFactor } from "../physics/internal/physicalInertiaFactor";
import { AutoMovieEngineMotionTrajectory } from "./AutoMovieEngineMotionTrajectory";
import { AutoMovieEngineMotionTrajectoryFailure } from "./AutoMovieEngineMotionTrajectoryFailure";
import { AirborneMomentumDefect } from "./internal/airborne/AirborneMomentumDefect";
import { AirborneRotationFlight } from "./internal/airborne/AirborneRotationFlight";
import { AirborneShapeHistory } from "./internal/airborne/AirborneShapeHistory";
import { AirborneShapeInertia } from "./internal/airborne/AirborneShapeInertia";
import { AirborneShapeReduction } from "./internal/airborne/AirborneShapeReduction";
import { AirborneTabulatedShapeHistory } from "./internal/airborne/AirborneTabulatedShapeHistory";
import type { IAirborneOwnedInstant } from "./internal/airborne/IAirborneOwnedInstant";
import { airborneInstantFactor } from "./internal/airborne/airborneInstantFactor";
import { isNativeAirborneHistory } from "./internal/airborne/isNativeAirborneHistory";
import { solveAirborneInvariant } from "./internal/solveAirborneInvariant";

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
   * @param seconds The second.
   * @returns Each bone's resolved transform.
   */
  export type IShape = (
    seconds: number,
  ) => IAutoMovieResolvedBones;

  /**
   * The bones' simultaneous rates at a second, used in place of the central
   * difference: origin metres per second and angular radians per second.
   *
   * @param seconds The second.
   * @param bones The shape's bones at that second.
   * @returns Each bone's rates, or undefined to keep the central difference.
   */
  export type IRates = (
    seconds: number,
    bones: IAutoMovieResolvedBones,
  ) =>
    | readonly (AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate | undefined)[]
    | undefined;

  /** The seconds a fixed shape holds over, `to` after `from`. */
  export interface IConstantSpan {
    /** The first second. */
    from: number;

    /** The last second. */
    to: number;
  }

  /** The uniform knots a tabulated history reads its shape at. */
  export interface ITabulatedSpan {
    /** The first second. */
    from: number;

    /** The last second. */
    to: number;

    /** The largest knot spacing, seconds. */
    step: number;

    /**
     * The most a mass part may turn across one interval, radians; an interval
     * that turns more is subdivided. Absent, none is.
     */
    turn?: number;
  }

  /**
   * Make the history of a shape held fixed over its span, from a copied rig
   * and fully resolved bones: one inertia and zero relative momentum.
   *
   * @param model The mass model.
   * @param skeleton The rig, copied.
   * @param source The fixed bones, copied.
   * @param span The seconds it holds over; unbounded when absent.
   * @returns The history, or undefined when the bones cannot be held fixed;
   *   use {@link history} then.
   */
  export function fixed(
    model: IMassModel,
    skeleton: IAutoMovieSkeleton,
    source: IAutoMovieResolvedBones,
    span?: IConstantSpan,
  ): IAutoMovieIntegrateAirborneRotation.IHistory | undefined {
    if (span !== undefined && span.to <= span.from)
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
      typeof AutoMovieEngineKinematics.resolveAutoMovieBoneRates
    > = AutoMovieEngineKinematics.resolveAutoMovieBoneRates(
      AutoMovieEngineKinematics.indexSkeletonTopology(rig),
      bones,
      local,
      {
        position: { x: 0, y: 0, z: 0 },
        linear: { x: 0, y: 0, z: 0 },
        angular: { x: 0, y: 0, z: 0 },
      },
    );
    if (rates === undefined) return undefined;

    // Bones that lack a mass-bearing one prove no fixed shape: the rates skip an
    // absent subtree without refusing it, so completeness is read here, before
    // the mass model would throw for the bone it cannot pose.
    const reduction: AirborneShapeReduction.IReduction =
      AirborneShapeReduction(model);
    if (
      reduction.bones.some(
        (bone: AutoMovieHumanoidBone): boolean =>
          rates[AutoMovieEngineBoneIndex[bone]] === undefined,
      )
    )
      return undefined;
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
    const factor: physicalInertiaFactor.IPrepared | null =
      physicalInertiaFactor(matrix);
    return Object.assign(
      (_seconds: number): IAirborneOwnedInstant =>
        AirborneShapeInertia(matrix, { x: 0, y: 0, z: 0 }, factor),
      {
        native: true as const,
        constant: factor ?? undefined,
        span: span === undefined ? undefined : { ...span },
      },
    );
  }

  /**
   * A shape's history: at each second, the composite inertia of the posed bones
   * and the relative momentum from the bones `DELTA` either side, second order in
   * `DELTA` for a sufficiently smooth shape. Each reduction poses the parts once at each distinct instant,
   * sharing their transformed centres with the mass-weighted centre. The two
   * fixed boundary stencils are read at preparation.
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
   * @param model The body's unchanged mass model, or a prepared copy of it.
   * @param shape The posed bones at a second, in the root's own frame (the root
   * at the origin, unturned): the composed shape without the flight's rotation.
   * Pure, and read up to `DELTA` outside the flight, or up to `2 DELTA` inside
   * it at its ends when `span` is given.
   * @param span The flight's take-off and touchdown, seconds; the shape is read
   * across them when absent.
   * @returns The history.
   */
  export function history(
    model: IMassModel,
    shape: IShape,
    span?: IAutoMovieIntegrateAirborneRotation.IHistorySpan,
  ): IAutoMovieIntegrateAirborneRotation.IHistory {
    return AirborneShapeHistory(
      model,
      shape,
      AutoMovieEngineMotionAirborneRotation.DELTA,
      span,
    );
  }

  /**
   * Build a history from actual simultaneous bone rates where the explicit
   * producer supplies them; unsupported instants retain the original millisecond
   * stencil and general history callbacks are unchanged. Every first numeric-node
   * construction calls the producer with that actual shape evaluation, including
   * stencil neighbors, and caches only numeric tensor/momentum or unavailability.
   * Revisited nodes never reread shape/rate callbacks, so query order cannot
   * select a different derivative path. The producer must derive rates for the
   * supplied current root-frame bones under unchanged model/curve prerequisites;
   * this data interface creates no constant/smoothness capability.
   */
  export function rated(
    model: IMassModel,
    shape: IShape,
    analytic: IRates,
    span?: IAutoMovieIntegrateAirborneRotation.IHistorySpan,
  ): IAutoMovieIntegrateAirborneRotation.IHistory {
    return AirborneShapeHistory(
      model,
      shape,
      AutoMovieEngineMotionAirborneRotation.DELTA,
      span,
      analytic,
    );
  }

  /**
   * Make a history tabulated once on uniform knots and interpolated between
   * them, reading the shape at the knots only: fourth order in the spacing for
   * a smooth shape over at least four intervals.
   *
   * @param model The mass model.
   * @param shape The shape's bones by second.
   * @param span The knots.
   * @param uniformCentre Receives each knot's centre of mass.
   * @returns The history.
   */
  export function tabulated(
    model: IMassModel,
    shape: IShape,
    span: ITabulatedSpan,
    uniformCentre?: (index: number, centre: IAutoMovieVector3) => void,
  ): IAutoMovieIntegrateAirborneRotation.IHistory {
    return AirborneTabulatedShapeHistory(model, shape, span, uniformCentre);
  }

  /**
   * Read the root's angular velocity from a shape instant and the momentum.
   *
   * @param instant The shape instant: its inertia and relative momentum.
   * @param momentum The whole-body angular momentum about the centre of mass.
   * @returns The root's angular velocity, radians per second.
   */
  export function rate(
    instant: IAutoMovieIntegrateAirborneRotation.IInstant,
    momentum: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const factor: physicalInertiaFactor.IPrepared | undefined =
      airborneInstantFactor(instant);
    const carried: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      momentum,
      instant.relative,
    );
    return factor === undefined
      ? applyInverseTensor(instant.inertia, carried)
      : factor.solve(carried);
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
  export function integrate(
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
          const factor: physicalInertiaFactor.IPrepared | undefined =
            airborneInstantFactor(instant);
          const principalBack: IAutoMovieQuaternion | undefined =
            factor === undefined
              ? AutoMovieEngineQuaternion.inverse(instant.inertia.rotation)
              : undefined;
          const rootMomentum: IAutoMovieVector3 =
            AutoMovieEngineVector3.subtract(carried, instant.relative);
          const w: IAutoMovieVector3 =
            factor === undefined
              ? applyInverseTensor(instant.inertia, rootMomentum, principalBack)
              : factor.solve(rootMomentum);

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
            const changed: IAutoMovieVector3 =
              factor === undefined
                ? applyInverseTensor(
                    instant.inertia,
                    tangentMomentum,
                    principalBack,
                  )
                : factor.solve(tangentMomentum);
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
        t0: props.t0,
        t1: props.t1,
        h: props.h,
        tolerance,
        errorScope,
        partition: props.partition,
        rotationDefect:
          props.momentumTolerance === undefined
            ? undefined
            : AirborneMomentumDefect(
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
        throw AirborneMomentumDefect.failure(
          error,
          history,
          momentum,
          props.momentumTolerance,
        );
      throw error;
    }
    return AirborneRotationFlight(trajectory, variations.length);
  }
}

/*
 * Apply the inverse composite tensor through its principal frame. The first
 * rotation returns an exclusively owned local vector, so dividing it in place
 * preserves each component's arithmetic without another record.
 */
function applyInverseTensor(
  frame: IAutoMoviePrincipalTensorFrame,
  vector: IAutoMovieVector3,
  back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  ),
): IAutoMovieVector3 {
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    back,
    vector,
  );
  local.x /= frame.moments.x;
  local.y /= frame.moments.y;
  local.z /= frame.moments.z;
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, local);
}

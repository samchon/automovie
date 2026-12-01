import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsTypes } from "../kinematics/AutoMovieEngineKinematicsTypes";
import { IntegrateAirborneRotationImplementation } from "./internal/IntegrateAirborneRotationImplementation";
import { AirborneConstantShapeHistory } from "./internal/airborne/AirborneConstantShapeHistory";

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
  export const DELTA: number = IntegrateAirborneRotationImplementation.DELTA;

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
    return AirborneConstantShapeHistory(model, skeleton, source, span);
  }

  /**
   * Make a shape's history: at each second, the composite inertia and the
   * momentum relative to the root, from the bones `DELTA` either side.
   *
   * @param model The mass model.
   * @param shape The shape's bones by second.
   * @param span The seconds read; the shape is read from `DELTA` before to
   *   `DELTA` after them. Unbounded when absent.
   * @returns The history.
   */
  export function history(
    model: IMassModel,
    shape: IShape,
    span?: IAutoMovieIntegrateAirborneRotation.IHistorySpan,
  ): IAutoMovieIntegrateAirborneRotation.IHistory {
    return IntegrateAirborneRotationImplementation.history(model, shape, span);
  }

  /**
   * Make a history that takes the bones' supplied rates in place of the
   * central difference, wherever they are given.
   *
   * @param model The mass model.
   * @param shape The shape's bones by second.
   * @param analytic The bones' rates by second.
   * @param span The seconds read; unbounded when absent.
   * @returns The history.
   */
  export function rated(
    model: IMassModel,
    shape: IShape,
    analytic: IRates,
    span?: IAutoMovieIntegrateAirborneRotation.IHistorySpan,
  ): IAutoMovieIntegrateAirborneRotation.IHistory {
    return IntegrateAirborneRotationImplementation.rated(
      model,
      shape,
      analytic,
      span,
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
    return IntegrateAirborneRotationImplementation.tabulated(
      model,
      shape,
      span,
      uniformCentre,
    );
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
    return IntegrateAirborneRotationImplementation.rate(instant, momentum);
  }

  /**
   * Integrate a body's root orientation in torque-free flight.
   *
   * @param props The shape history, flight and momentum.
   * @returns The flight orientation, read by time.
   */
  export function integrate(
    props: IAutoMovieIntegrateAirborneRotation.IProps,
  ): IAutoMovieIntegrateAirborneRotation.IFlight {
    return IntegrateAirborneRotationImplementation.integrateAirborneRotation(
      props,
    );
  }
}

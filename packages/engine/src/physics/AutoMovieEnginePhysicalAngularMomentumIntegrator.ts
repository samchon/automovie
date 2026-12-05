// Ported from IHMC Open Robotics Software (Apache-2.0), develop:
// ihmc-common-walking-control-modules/src/main/java/us/ihmc/
// commonWalkingControlModules/capturePoint/controller/AngularMomentumIntegrator.java
// constructor l.35-48, reset() l.50-53 and update() l.55-88; parameters from
// zulu/.../ZuluICPControllerParameters.java l.33-41 and l.86-96, and
// ihmc-robotics-toolkit IntegratorGains.java l.7-9; the stuck flag's
// GlitchFilteredYoBoolean.set l.50-57 (ihmc-yovariables).
import type { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";

/**
 * IHMC's smart capture-point integrator.
 *
 * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/AngularMomentumIntegrator.java
 */
export namespace AutoMovieEnginePhysicalAngularMomentumIntegrator {
  /**
   * Prepare one update of the capture-point error integral.
   *
   * The integral feeds the centroidal moment pivot only while the body is
   * stuck.
   *
   * - A plan faster than the threshold clears the flag and integral (l.57-63).
   * - Else a centre of mass slower than it sets the flag, which stays until
   *   the plan moves or `reset` (l.65-67).
   * - While stuck, the integral leaks by the ratio to the power dt, gathers
   *   `K_i dt` times the error and is clamped to its maximum; a gain under
   *   1e-10 zeroes it (l.69-82). Otherwise it is zero (l.84-87).
   *
   * The reference's glitch filter is only ever `set`, so the flag is a plain
   * boolean here.
   *
   * @param prepared The update period, seconds, and the gains, Zulu's by
   *   default.
   * @returns The update from the state, plan rate, centre-of-mass velocity
   *   and dead-banded capture-point error to a new state.
   */
  export function prepareAdvance(
    prepared: IPrepareInput,
  ): (input: IInput) => AutoMovieEnginePhysicalAngularMomentumIntegrator.IState {
    const gains: AutoMovieEnginePhysicalAngularMomentumIntegrator.IGains = {
      ...AutoMovieEnginePhysicalAngularMomentumIntegrator.ZULU,
      ...prepared.gains,
    };
    const scale: number = prepared.dt * gains.ki;
    const leak: number = Math.pow(gains.leak, prepared.dt);
    const idle: boolean = Math.abs(gains.ki) < 1e-10;
    return (
      input: IInput,
    ): AutoMovieEnginePhysicalAngularMomentumIntegrator.IState => {
      if (
        Math.hypot(input.desiredVelocity.x, input.desiredVelocity.y) >
        gains.threshold
      )
        return { stuck: false, integral: { x: 0, y: 0 } };
      const stuck: boolean =
        Math.hypot(input.velocity.x, input.velocity.y) < gains.threshold
          ? true
          : input.state.stuck;
      if (!(gains.smart && stuck)) return { stuck, integral: { x: 0, y: 0 } };

      // integral <- integral leak^dt + K_i dt error, held within the maximum
      // length (l.71-80).
      let integral: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
        x: input.state.integral.x * leak + input.error.x * scale,
        y: input.state.integral.y * leak + input.error.y * scale,
      };
      const length: number = Math.hypot(integral.x, integral.y);
      if (length > gains.maximum)
        integral = {
          x: integral.x * (gains.maximum / length),
          y: integral.y * (gains.maximum / length),
        };
      if (idle) integral = { x: 0, y: 0 };
      return { stuck, integral };
    };
  }

  /** What every controller update shares. */
  export interface IPrepareInput {
    /** The update period, seconds. */
    dt: number;
    /** Overrides for the default gains. */
    gains?: Partial<AutoMovieEnginePhysicalAngularMomentumIntegrator.IGains>;
  }

  /** Inputs for one controller update. */
  export interface IInput {
    /** Previous controller state. */
    state: Readonly<AutoMovieEnginePhysicalAngularMomentumIntegrator.IState>;
    /** Desired planar velocity. */
    desiredVelocity: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
    /** Observed velocity. */
    velocity: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
    /** Current planar feedback error. */
    error: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
  }

  /** The integrator's state. */
  export interface IState {
    /** Whether the body is stuck (`isICPStuck`). */
    stuck: boolean;

    /** The integral added to the pivot (`feedbackCMPIntegral`), metres. */
    integral: AutoMovieEnginePhysicalPlanarPolygon.IPoint;
  }

  /** The integrator's gains. */
  export interface IGains {
    /** Whether the smart integrator runs (`useSmartICPIntegrator`). */
    smart: boolean;

    /** The integral gain K_i, per second. */
    ki: number;

    /** The speed under which the body is stuck, metres per second. */
    threshold: number;

    /** The integral's leak ratio per second, one for none. */
    leak: number;

    /** The integral's largest length, metres. */
    maximum: number;
  }

  /**
   * Zulu's gains.
   *
   * The smart integrator on, `K_i` 2.0 and a 0.06 m/s stuck threshold; leak
   * ratio 1.0 and an unbounded maximum (`IntegratorGains` l.7-9).
   */
  export const ZULU: Readonly<IGains> = {
    smart: true,
    ki: 2.0,
    threshold: 0.06,
    leak: 1.0,
    maximum: Number.POSITIVE_INFINITY,
  };

  /**
   * Create an integrator, not stuck and with a zero integral.
   *
   * @returns The new state.
   */
  export function create(): IState {
    return { stuck: false, integral: { x: 0, y: 0 } };
  }

  /**
   * Reset an integrator as the controller initializes (l.50-53).
   *
   * The stuck flag clears; the integral is kept.
   *
   * @param state The state to reset.
   * @returns The reset state.
   */
  export function reset(state: Readonly<IState>): IState {
    return { stuck: false, integral: { ...state.integral } };
  }
}

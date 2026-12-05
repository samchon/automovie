import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalStanceDemand } from "./AutoMovieEnginePhysicalStanceDemand";

/**
 * Stance balance: the support wrench holding an inverted pendulum.
 *
 * - State: `ξ = c + v / ω`, `ω = √(g / z0)`, moves as `ξ' = ω (ξ - u)`
 *   about the centre of pressure `u` (Hof et al. 2005).
 * - Command: `u = ξ + k (ξ - ξ_ref)` (Pratt et al., M2V2, Eq. 1), kept on
 *   the margin-shrunk support and within each leg's capacity; the support is
 *   shared by capture, torso moment and convergence in that order.
 * - Wrench: the horizontal force `m ω² (c - u)`, the weight with a narrow
 *   height servo, and the offset moment: the torso servo's, or past the
 *   support edge a hip strategy (Stephens 2011, Eqs. 5.23, 5.26).
 * - Bearing: each foot bears on its latched, shrunk outline; an infeasible
 *   wrench gives up force, then moment, then weight (Stephens 2011, 5.11).
 */
export namespace AutoMovieEnginePhysicalStanceBalance {
  /**
   * The centres of pressure's margin from the planted edges, metres.
   *
   * Twice the quiet-stance error of the realized centre of pressure; M2V2,
   * footnote 2, gives the shrinking but no number.
   */
  export const MARGIN: number = 0.02;

  /**
   * The centre-of-pressure gain `k`.
   *
   * `k <= 1 - 2 MARGIN / b` for the smallest stance half-width `b`, so the
   * command reaches the shrunken edge only past the in-place bound.
   */
  export const GAIN: number = 0.8;

  /** The height servo's band about the weight, as a share of it. */
  export const BAND: number = 0.2;

  /**
   * The centre-of-pressure integral's gain per 120 Hz frame.
   *
   * A slow integral on the command's realization error (Stephens 2011, Eq.
   * 5.31, gives 0.1 to 0.25).
   */
  export const INTEGRAL: number = 0.15;

  /**
   * The foot lift bound, metres, held for `DWELL`.
   *
   * A planted foot stops bearing, and a seated sole's edge unseats, past it;
   * the motion audit's lift verdict reads the same bound. It is a contact
   * skin, so a 0.47 mm creep or the solver's 0.1 mm tolerance never unseats
   * a loaded foot; quiet-stance lifts stay far below it.
   */
  export const LIFT: number = 0.005;

  /** The lift below which a foot reseats, half of `LIFT`, held for `DWELL`. */
  export const RESEAT: number = LIFT / 2;

  /** The dwell of a seating change, seconds. */
  export const DWELL: number = 1 / 60;

  /**
   * How long a foot's bearing and flatness shares ramp, seconds.
   *
   * A contact change bounds the foot's force over this window, as WBDC does
   * (Kim et al. 2018). Six 120 Hz frames (stated; no source gives one).
   */
  export const FADE: number = 0.05;

  /**
   * A foot's measured-load time constant, one 120 Hz frame, seconds.
   *
   * The low pass keeps one substep's contact flicker from deciding bearing.
   */
  export const LOAD_SECONDS: number = 1 / 120;

  /**
   * The weight share of measured load at which a foot starts bearing.
   *
   * With `RELEASE`, a hysteresis band (stated; no source gives numbers).
   */
  export const TOUCH: number = 0.05;

  /** The weight share of measured load below which a foot stops bearing. */
  export const RELEASE: number = 0.025;

  /** The centre-of-pressure integral's persisted state. */
  export interface IIntegral {
    /** The bias added to the command, world metres. */
    bias: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    /** The centre of mass's low-passed horizontal acceleration, m/s². */
    acceleration: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    /** Its horizontal velocity at the previous call, metres per second. */
    velocity?: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    /** The limb swinging at the previous call; a change resets the bias. */
    swing?: string;

    /** The last commanded centre of pressure, world metres. */
    command?: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /**
   * Prepare the centre-of-pressure integral's advance per control frame.
   *
   * `u_bias += K_i (u_cmd - u_real)`, with `u_real = c - c'' / ω²` and `c''`
   * low-passed over one frame (Stephens 2011, Eq. 5.31). The bias stays
   * within `MARGIN`, holds while `frozen` is set, and resets when a swing
   * starts or lands.
   *
   * @param dt The control frame, seconds.
   * @returns From the integral's state and a step's balance, its next state.
   */
  export function prepareIntegrate(
    dt: number,
  ): (input: IIntegrateInput) => IIntegral {
    const share: number = Math.min(1, dt / LOAD_SECONDS);
    const gain: number = INTEGRAL * share;
    return (input: IIntegrateInput): IIntegral => {
      const { state, result } = input;
      const last: AutoMovieEnginePhysicalIcpPlannerTools.IFloor | undefined =
        state.velocity;
      const acceleration: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = last
        ? {
            x:
              state.acceleration.x +
              ((result.velocity.x - last.x) / dt - state.acceleration.x) *
                share,
            z:
              state.acceleration.z +
              ((result.velocity.z - last.z) / dt - state.acceleration.z) *
                share,
          }
        : { ...state.acceleration };
      const next: IIntegral = {
        ...state,
        bias: input.reset ? { x: 0, z: 0 } : { ...state.bias },
        acceleration,
        velocity: { x: result.velocity.x, z: result.velocity.z },
      };
      if (input.reset || input.frozen) return next;
      const omega2: number = result.omega * result.omega;
      const x: number =
        state.bias.x +
        gain *
          (result.pressure.x -
            (input.real?.x ?? result.center.x - acceleration.x / omega2));
      const z: number =
        state.bias.z +
        gain *
          (result.pressure.z -
            (input.real?.z ?? result.center.z - acceleration.z / omega2));
      const size: number = Math.hypot(x, z);
      return {
        ...next,
        bias:
          size > MARGIN
            ? { x: x * (MARGIN / size), z: z * (MARGIN / size) }
            : { x, z },
      };
    };
  }

  /**
   * Whether the trunk passes the hip strategy's range within a pendulum time.
   *
   * The tilt plus the body's rotation rate `|k_h| / I_h` over `ω`, read from
   * the centroidal momentum rather than the trunk's own rate, which a
   * landing's impact swings back and forth (Stephens 2011, Table 4.1, Eqs.
   * 3.23-3.26; Lee and Goswami 2012).
   *
   * @param input The tilt, radians; the horizontal momentum, kg m² / s; the
   *   composite inertia, kg m²; the pendulum frequency, per second; the
   *   range, radians.
   * @returns Whether a step is asked for.
   */
  export function tipping(input: ITippingInput): boolean {
    const rate: number =
      input.inertia > 0
        ? Math.hypot(input.momentum.x, input.momentum.z) / input.inertia
        : 0;
    return input.tilt + rate / input.omega > input.range;
  }

  /**
   * The longest a ramping landed foot defers the next step, seconds.
   *
   * Four fade windows (stated).
   */
  export const UNLOAD: number = 4 * FADE;

  /**
   * Whether a limb about to swing lifts.
   *
   * Its share must have ramped out and its load fallen under `RELEASE`; a
   * carried foot waits, its step replanned each frame (Feng et al. 2015,
   * Figure 2), since lifting it loaded throws the body up (Pratt et al.,
   * M2V2, Section VII-A; Herzog et al. 2016, Section 5.3).
   *
   * @param input The limb's bearing share, and its measured load and the
   *   weight, newtons.
   * @returns Whether it lifts.
   */
  export function release(input: IReleaseInput): boolean {
    return input.bearing <= 0 && input.load <= RELEASE * input.weight;
  }

  /**
   * Detect a lifted swing foot's early touchdown.
   *
   * A load above `TOUCH` on two successive substeps before the minimum phase
   * rejoins the support and replans the step; one substep's scuff does not
   * (Stephens 2011, Figure 4.6; Feng et al. 2015, Section III-A4). Only a
   * foot that has cleared the floor and is coming down can touch down;
   * otherwise its load is the floor it never left or a rising toe's scrape.
   *
   * @param input The foot's measured load and the weight, newtons; whether it
   *   has cleared the floor since lift-off; whether it is coming down; when its
   *   load began, local seconds, if it is pressing; the present local seconds;
   *   and the substep, seconds.
   * @returns When its present load began, absent while it does not press, has
   *   not cleared or still rises, and whether it has touched down.
   */
  export function touchdown(input: ITouchdownInput): ITouchdownResult {
    if (
      !input.cleared ||
      !input.descending ||
      input.load <= TOUCH * input.weight
    )
      return { landed: false };
    const since: number = input.since ?? input.seconds;
    return { since, landed: input.seconds - since >= input.dt - 1e-9 };
  }

  /**
   * Whether the next step may be decided.
   *
   * Not before a landed foot has ramped in, since its transient moves the
   * capture point (Pratt et al., M2V2, Section IX-C); then once the capture
   * point stays outside for `DWELL` (Koolen et al., Corollary 3).
   *
   * @param input The landed foot's bearing share, if a foot landed and is
   *   ramping in; when the capture point left the support, local seconds; the
   *   present local seconds.
   * @returns Whether a step may be asked for.
   */
  export function ready(input: IReadyInput): boolean {
    return (
      (input.landing === undefined || input.landing >= 1) &&
      input.outside !== undefined &&
      input.seconds - input.outside >= DWELL - 1e-9
    );
  }

  /** The largest trunk error the root servo acts on, radians (stated). */
  export const TORSO_ERROR: number = 0.2;

  /**
   * Bring the intended trunk rotation within `limit` of the actual one.
   *
   * The turn keeps its axis, so the servo acts on a saturated error (Feng et
   * al. 2013, Section III-B).
   *
   * @param actual The trunk's actual world rotation.
   * @param intended Its intended world rotation.
   * @param limit The largest error kept, radians.
   * @returns The rotation the servo aims at.
   */
  export function saturate(
    actual: IAutoMovieQuaternion,
    intended: IAutoMovieQuaternion,
    limit: number,
  ): IAutoMovieQuaternion {
    let turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      intended,
      AutoMovieEngineQuaternion.inverse(actual),
    );
    if (turn.w < 0) turn = { x: -turn.x, y: -turn.y, z: -turn.z, w: -turn.w };
    const sine: number = Math.hypot(turn.x, turn.y, turn.z);
    const angle: number = 2 * Math.atan2(sine, turn.w);
    if (angle <= limit || sine <= 0) return intended;
    const half: number = limit / 2;
    const scale: number = Math.sin(half) / sine;
    return AutoMovieEngineQuaternion.multiply(
      {
        x: turn.x * scale,
        y: turn.y * scale,
        z: turn.z * scale,
        w: Math.cos(half),
      },
      actual,
    );
  }

  /** The `input` argument of the prepared integral. */
  export interface IIntegrateInput {
    /** The integral's state before the step. */
    state: Readonly<IIntegral>;

    /** This step's command, centre of mass, velocity and pendulum rate. */
    result: AutoMovieEnginePhysicalStanceDemand.IResult;

    /**
     * Whether the bias holds this frame.
     *
     * Set while the command is clamped, a push lands, a foot is not flat or a
     * limb swings.
     */
    frozen: boolean;

    /** Whether the bias resets to zero this frame: a swing starts or lands. */
    reset: boolean;

    /** The measured realized centre of pressure; absent reads the pendulum. */
    real?: IAutoMovieVector3;
  }

  /** The `input` argument of `tipping`. */
  export interface ITippingInput {
    /** The trunk's tilt from its intended upright, radians. */
    tilt: number;

    /** The centroidal angular momentum, kg m² / s; only X and Z are read. */
    momentum: IAutoMovieVector3;

    /** The body's composite moment of inertia, kg m^2. */
    inertia: number;

    /** The pendulum's frequency, per second. */
    omega: number;

    /** The hip strategy's range, radians. */
    range: number;
  }

  /** The `input` argument of `release`. */
  export interface IReleaseInput {
    /** The limb's bearing share, in [0, 1]. */
    bearing: number;

    /** The limb's low-passed measured load, newtons. */
    load: number;

    /** The body's weight, newtons. */
    weight: number;
  }

  /** The `input` argument of `touchdown`. */
  export interface ITouchdownInput {
    /** The foot's measured load, newtons. */
    load: number;

    /** The body's weight, newtons. */
    weight: number;

    /** Whether the foot has cleared the floor since its lift-off. */
    cleared: boolean;

    /** Whether the foot is coming down. */
    descending: boolean;

    /** When the foot's present load began, local seconds, if it is pressing. */
    since: number | undefined;

    /** The present time, local seconds. */
    seconds: number;

    /** The substep, seconds. */
    dt: number;
  }

  /** The result of `touchdown`. */
  export interface ITouchdownResult {
    /**
     * When the foot's present load began, local seconds.
     *
     * Absent while it does not press, has not cleared the floor or still rises.
     */
    since?: number;

    /** Whether the foot has touched down. */
    landed: boolean;
  }

  /** The `input` argument of `ready`. */
  export interface IReadyInput {
    /** The landed foot's bearing share, if a foot landed and is ramping in. */
    landing?: number;

    /** When the capture point left the support, local seconds, if outside. */
    outside: number | undefined;

    /** The present time, local seconds. */
    seconds: number;
  }
}

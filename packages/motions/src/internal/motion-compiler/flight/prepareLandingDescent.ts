import { AutoMovieCoreMotionOscillator } from "@automovie/core";
import type { IAutoMovieMotionOscillator } from "@automovie/interface";

/**
 * Time constants after which the source calls the landing settled
 * (`settling_time = -8 / eig_z`, `SLIP_dynamics::SLIP_dynamics`).
 */
const SETTLED: number = 8;

/** How a body arrives on its feet. */
export interface ILandingDescent {
  /** Its height at the touchdown above the one it rests at, metres. */
  readonly offset: number;

  /** Its vertical velocity there, metres per second, positive up. */
  readonly velocity: number;

  /** The farthest it may sink under its rest, metres. */
  readonly travel: number;

  /** The seconds it has to settle in. */
  readonly seconds: number;
}

/** The one damped system a landing body settles on. */
export interface ILandingDescentCourse {
  /** One over its time constant, per second. */
  readonly rate: number;

  /** Seconds from the touchdown to the lowest point; undefined without one. */
  readonly bottom: number | undefined;

  /** How an offset from rest decays by a second after the touchdown. */
  readonly settle: (t: number) => ILandingSettling;
}

/**
 * The system's answer to a unit offset and to a unit velocity.
 *
 * It is linear, so an offset `x` that arrives at `v` stands at
 * `held x + carried v`.
 */
export interface ILandingSettling {
  /** The share of the offset that is left. */
  readonly held: number;

  /** The offset a unit velocity has made, seconds. */
  readonly carried: number;

  /** The rate of `held`, per second. */
  readonly heldRate: number;

  /** The rate of `carried`. */
  readonly carriedRate: number;
}

/**
 * Bring a landing body to rest without a bounce.
 *
 * Roscia, Focchi, Del Prete, Caldwell and Semini, "Reactive Landing Controller
 * for Quadruped Robots" (2023, arXiv 2305.07748, section III), in
 * `iit-DLSLab/reactive_landing_controller` at 990c2377,
 * `controller/SLIP_dynamics/slip_dynamics.cpp` (Apache-2.0): after touchdown the
 * body's height is a critically damped mass and spring about its standing
 * height. Its stiffness is the larger of the one that settles in time and the
 * one, `m (v / (e travel))^2`, that keeps the body above its lowest clearance
 * (`SLIP_dynamics::set_init`). The trunk's angles follow the same system from
 * the angles and the rates of the touchdown (`LandingController.landed`).
 *
 * The source lands at its standing height. The system is linear, so an offset
 * from that height adds its own monotone decay: an arrival below the rest uses
 * up travel and one above it only adds clearance.
 *
 * The other joints come to their stance as offsets that decay from their value
 * and their rate with the same system (Holden, "Spring-It-On", 2021;
 * `orangeduck/Motion-Matching`, `spring.h`, `inertialize_transition` and
 * `decay_spring_damper_exact`).
 *
 * @param descent The arrival and the room it has to stop in.
 * @returns The system, or null when the arrival leaves no travel to stop in.
 */
export function prepareLandingDescent(
  descent: ILandingDescent,
): ILandingDescentCourse | null {
  const { offset, velocity, travel, seconds }: ILandingDescent = descent;
  const speed: number = Math.max(0, -velocity);
  const room: number = travel + Math.min(0, offset);
  if (speed > 0 && room <= 0) return null;
  const rate: number = Math.max(
    SETTLED / seconds,
    speed === 0 ? 0 : speed / (Math.E * room),
  );
  // `x` starts from a unit offset and `y` from a unit velocity.
  const unit: (t: number) => IAutoMovieMotionOscillator.IState =
    AutoMovieCoreMotionOscillator.prepareAdvance({
      frequency: rate / (2 * Math.PI),
      damping: 1,
      state: { value: { x: 1, y: 0, z: 0 }, rate: { x: 0, y: 1, z: 0 } },
    });
  // y = (offset + slope t) e^(-rate t) turns where its rate is zero.
  const slope: number = velocity + rate * offset;
  return {
    rate,
    bottom: speed > 0 && slope < 0 ? velocity / (rate * slope) : undefined,
    settle: (t: number): ILandingSettling => {
      const at: IAutoMovieMotionOscillator.IState = unit(t);
      return {
        held: at.value.x,
        carried: at.value.y,
        heldRate: at.rate.x,
        carriedRate: at.rate.y,
      };
    },
  };
}

export namespace prepareLandingDescent {
  /**
   * The travel of a landing that states none, as a share of the height the
   * standing body's mass centre is at: `max_spring_compression = 0.4 * self.L`,
   * `LandingController`.
   */
  export const TRAVEL: number = 0.4;

  /**
   * The seconds the spring that just keeps {@link TRAVEL} takes to settle.
   *
   * @param descent The speed of the arrival, metres per second, positive down.
   * @param height The height of the standing body's mass centre, metres.
   * @returns The seconds; endless for an arrival without a descent.
   */
  export function settling(descent: number, height: number): number {
    return descent <= 0
      ? Infinity
      : (SETTLED * Math.E * TRAVEL * height) / descent;
  }
}

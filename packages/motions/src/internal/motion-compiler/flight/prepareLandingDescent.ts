import {
  AutoMovieCoreMotionOscillator,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionOscillator,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Time constants after which the source calls the landing settled
 * (`settling_time = -8 / eig_z`, `SLIP_dynamics::SLIP_dynamics`).
 */
const SETTLED: number = 8;

/** What a landing starts from and where it comes to rest. */
export interface ILandingDescent {
  /** The root at the touchdown, metres. */
  readonly root: IAutoMovieVector3;

  /** Its velocity there, metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** The root standing over the support, metres. */
  readonly rest: IAutoMovieVector3;

  /** The farthest it may sink under its rest, metres. */
  readonly travel: number;

  /** The seconds it has to settle in. */
  readonly seconds: number;
}

/** A prepared landing. */
export interface ILandingDescentCourse {
  /** Seconds from the touchdown to the lowest point; undefined without one. */
  readonly bottom: number | undefined;

  /** The root at a second after the touchdown. */
  readonly position: (t: number) => IAutoMovieVector3;

  /** The share of a held angle given up at a second after the touchdown. */
  readonly share: (t: number) => number;
}

/**
 * Bring a landing body to rest over its support without a bounce.
 *
 * Roscia, Focchi, Del Prete, Caldwell and Semini, "Reactive Landing Controller
 * for Quadruped Robots" (2023, arXiv 2305.07748, section III), in
 * `iit-DLSLab/reactive_landing_controller` at 990c2377,
 * `controller/SLIP_dynamics/slip_dynamics.cpp` (Apache-2.0): after touchdown the
 * body's height is a critically damped mass and spring about its standing
 * height. Its stiffness is the larger of the one that settles in time and the
 * one, `m (v / (e travel))²`, that keeps the body above its lowest clearance
 * (`SLIP_dynamics::set_init`). Trunk angles follow the same system
 * (`LandingController.landed_phase`).
 *
 * The source lands at its standing height. The system is linear, so an offset
 * from that height adds its own monotone decay: an arrival below the rest uses
 * up travel and one above it only adds clearance.
 *
 * The source's level dynamics hold for feet it has placed under the capture
 * point. These feet are given, so the level path takes the same system as a
 * critical spring from a position and velocity to a goal (Holden, "Spring-It-On",
 * 2021, `critical_spring_damper_exact`).
 *
 * @param descent The touchdown, the rest and the room between them.
 * @returns The course, or null when the arrival leaves no travel to stop in.
 */
export function prepareLandingDescent(
  descent: ILandingDescent,
): ILandingDescentCourse | null {
  const { root, velocity, rest, travel, seconds }: ILandingDescent = descent;
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(root, rest);
  const speed: number = Math.max(0, -velocity.y);
  const room: number = travel + Math.min(0, offset.y);
  if (speed > 0 && room <= 0) return null;
  const rate: number = Math.max(
    SETTLED / seconds,
    speed === 0 ? 0 : speed / (Math.E * room),
  );
  const spring: IAutoMovieMotionOscillator.ISpring = {
    frequency: rate / (2 * Math.PI),
    damping: 1,
  };
  const at: (t: number) => IAutoMovieMotionOscillator.IState =
    AutoMovieCoreMotionOscillator.prepareAdvance({
      ...spring,
      state: { value: offset, rate: velocity },
    });
  const held: (t: number) => IAutoMovieMotionOscillator.IState =
    AutoMovieCoreMotionOscillator.prepareAdvance({
      ...spring,
      state: { value: { x: 1, y: 0, z: 0 }, rate: { x: 0, y: 0, z: 0 } },
    });
  // y = (offset + slope t) e^(-rate t) turns where its rate is zero.
  const slope: number = velocity.y + rate * offset.y;
  return {
    bottom: speed > 0 && slope < 0 ? velocity.y / (rate * slope) : undefined,
    position: (t: number): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(rest, at(t).value),
    share: (t: number): number => 1 - held(t).value.x,
  };
}

export namespace prepareLandingDescent {
  /**
   * The travel of a landing that states none, as a share of the height the hips
   * stand at: `max_spring_compression = 0.4 * self.L`, `LandingController`.
   */
  export const TRAVEL: number = 0.4;
}

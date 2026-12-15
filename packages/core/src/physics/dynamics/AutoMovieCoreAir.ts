import type {
  IAutoMovieBallisticSolution,
  IAutoMovieClip,
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AIR_DENSITY } from "../../internal/physical-air/AIR_DENSITY";
import { SOUND_SPEED } from "../../internal/physical-air/SOUND_SPEED";
import { bakeProjectileTrajectory } from "../../internal/physical-air/bakeProjectileTrajectory";
import { prepareAirProjectile } from "../../internal/physical-air/prepareAirProjectile";
import { prepareSolveBallisticLaunch as prepareSolveBallisticLaunchOwner } from "../../internal/physical-air/prepareSolveBallisticLaunch";
import { solveMovingLaunch as solveMovingLaunchOwner } from "../../internal/physical-air/solveMovingLaunch";
import { AutoMovieCoreGravity } from "./AutoMovieCoreGravity";

/**
 * Air properties and projectile flight through them.
 *
 * Every drag law reads this air when its caller states none: the ICAO
 * Standard Atmosphere at mean sea level, 15 °C and 101 325 Pa (ICAO Doc 7488;
 * ISO 2533:1975). Air at another height or temperature is the caller's to
 * state.
 */
export namespace AutoMovieCoreAir {
  /** Sea-level standard air density, 1.225 kg/m³. */
  export const DENSITY: number = AIR_DENSITY;

  /** Sea-level standard speed of sound, in m/s, in the air of `DENSITY`. */
  export const SOUND: number = SOUND_SPEED;

  /**
   * Prepare a reader of a projectile's state `t` seconds after launch.
   *
   * Without drag it is the closed form `p = origin + v·t + ½·g·t²`; with drag,
   * the projectile's own flight or one solved here once, holding the launch
   * state before `t = 0`. An attitude adds the rotation: `+Z` turned onto the
   * velocity, the launch rotation spun by `rate·t` about the axis, or the
   * launch rotation kept.
   */
  export function prepareProjectile(
    p: IAutoMovieProjectile,
  ): (t: number) => IAutoMovieProjectileState {
    return prepareAirProjectile(p);
  }

  /**
   * Bake a projectile's position and attitude into a node clip at `fps`.
   *
   * The first key is at zero and the last is at `duration`. The stated
   * attitude supplies the rotation, or the model's forward axis follows its
   * world velocity. Prepare a drag flight through the closing key before
   * sampling it.
   */
  export function projectileTrajectory(
    node: string,
    p: IAutoMovieProjectile,
    duration: number,
    fps: number = 30,
  ): IAutoMovieClip {
    return bakeProjectileTrajectory(node, p, duration, fps);
  }

  /**
   * Prepare a solver of the launch velocity that lands a fixed-speed shot.
   *
   * The inverse of {@link prepareProjectile}, without drag. `arc` picks the
   * flat direct or the lobbed high solution of the range equation
   * `tanθ = (s² ± √(s⁴ − g(g·d² + 2h·s²))) / (g·d)`; a vertical target is
   * solved along gravity, and zero gravity shoots down the sightline. The
   * solver returns `null` out of range, and always for a non-positive speed.
   */
  export function prepareSolveBallisticLaunch(
    origin: IAutoMovieVector3,
    speed: number,
    gravity: IAutoMovieVector3 = AutoMovieCoreGravity.down(),
    arc: "direct" | "high" = "direct",
  ): (target: IAutoMovieVector3) => IAutoMovieBallisticSolution | null {
    return prepareSolveBallisticLaunchOwner(origin, speed, gravity, arc);
  }

  /**
   * Solve the launch that leads a moving target to where it will be.
   *
   * `targetAt(t)` is the target's world position at flight time `t`. The
   * flight time is iterated to a fixed point through
   * {@link prepareSolveBallisticLaunch}; it settles when the target is slower
   * than the shot. Otherwise the closest of `iterations` solves is returned.
   * `null` when an iterate is out of range or the speed is non-positive.
   */
  export function solveMovingLaunch(
    origin: IAutoMovieVector3,
    targetAt: (t: number) => IAutoMovieVector3,
    speed: number,
    gravity: IAutoMovieVector3 = AutoMovieCoreGravity.down(),
    arc: "direct" | "high" = "direct",
    iterations: number = 8,
  ): IAutoMovieBallisticSolution | null {
    return solveMovingLaunchOwner(
      origin,
      targetAt,
      speed,
      gravity,
      arc,
      iterations,
    );
  }
}

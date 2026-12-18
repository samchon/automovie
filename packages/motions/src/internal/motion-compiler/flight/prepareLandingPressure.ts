import {
  AutoMovieCoreGravity,
  AutoMovieCoreMotionTrajectory,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILandingSettling } from "./ILandingSettling";
import type { ILandingPressure } from "./ILandingPressure";
import type { ILandingPressureCourse } from "./ILandingPressureCourse";

/**
 * Find the centre of pressure that brings a landing body to rest above it.
 *
 * Roscia et al. 2023 (arXiv 2305.07748, section III), in
 * `iit-DLSLab/reactive_landing_controller` at 990c2377,
 * `controller/SLIP_dynamics/slip_dynamics.cpp` (Apache-2.0). The forces pass
 * through the mass centre, so it leaves the pressure point at
 * `x'' = (g + z'') / z (x - u)` while its height settles (`xy_dynamics`). One
 * fixed `u` is chosen so that the body's last speed and its last distance from
 * `u` are least, weighed evenly (`compute_zmp`, with the weights `w_v = w_p = 1`
 * and `w_u = 0` of `LandingController`).
 *
 * The level system is linear with one variable coefficient, so its two basic
 * solutions are integrated once and every read combines them.
 *
 * @param landing The mass centre's arrival, its rest and its descent.
 * @returns The pressure point and the level way.
 */
export function prepareLandingPressure(
  landing: ILandingPressure,
): ILandingPressureCourse {
  const { centre, velocity, rest, descent, seconds }: ILandingPressure = landing;
  const above: number = centre.y - rest;
  /** The level pull over the distance from the pressure point, per second squared. */
  const stiffness = (t: number): number => {
    const { held, carried, heldRate, carriedRate }: ILandingSettling =
      descent.settle(t);
    const offset: number = held * above + carried * velocity.y;
    const rate: number = heldRate * above + carriedRate * velocity.y;
    const acceleration: number =
      -2 * descent.rate * rate - descent.rate ** 2 * offset;
    return (AutoMovieCoreGravity.STANDARD + acceleration) / (rest + offset);
  };
  // A unit distance and a unit speed, each with its own rate.
  const basis: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    AutoMovieCoreMotionTrajectory.integrateMotionTrajectory({
      f: (
        t: number,
        [distance, leaving, carried, speed]: readonly number[],
      ): IAutoMovieIntegrateMotionTrajectory.IRate => {
        const pull: number = stiffness(t);
        return { dx: [leaving!, pull * distance!, speed!, pull * carried!] };
      },
      x0: [1, 0, 0, 1],
      start: 0,
      end: seconds,
    }).value;
  const [distance, leaving, carried, speed]: number[] = basis.at(seconds).x;
  const ahead: number =
    (leaving! * speed! + distance! * carried!) /
    (leaving! ** 2 + distance! ** 2);
  const level: IAutoMovieVector3 = { x: velocity.x, y: 0, z: velocity.z };
  return {
    point: AutoMovieCoreVector3.addScaled(
      { x: centre.x, y: 0, z: centre.z },
      level,
      ahead,
    ),
    way: (t: number): IAutoMovieVector3 => {
      const [distance, , carried]: number[] = basis.at(t).x;
      return AutoMovieCoreVector3.scale(
        level,
        ahead * (1 - distance!) + carried!,
      );
    },
  };
}

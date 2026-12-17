import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { SIEGE_ARM_REST } from "./SIEGE_ARM_REST";
import type { SiegeArmDrawn } from "./SiegeArmDrawn";

/**
 * The arm's pendulum about its axle at rest (level): its moment, its mass,
 * its centre of mass's lever and the travel at which it hangs at rest.
 *
 * @param d The engine's dimensions.
 * @returns The pendulum.
 */
export function pendulumSiegeArm(
  d: SiegeArmDrawn,
): IAutoMovieMotionProfile.IBody {
  const long: number = d.armLength!;
  const short: number = d.shortArm!;
  const beam: number = d.armMass!;
  const counter: number = d.counterweight ?? 0;
  const stone: number = d.projectile!;
  const mass: number = beam + counter + stone;
  const middle: number = (long - short) / 2;
  const moment: number =
    (beam * (long ** 3 + short ** 3)) / (3 * (long + short)) +
    counter * short * short +
    stone * long * long;
  const centre: number =
    (beam * middle - counter * short + stone * long) / mass;
  return {
    moment,
    mass,
    arm: Math.abs(centre),
    rest: centre < 0 ? SIEGE_ARM_REST : -SIEGE_ARM_REST,
  };
}

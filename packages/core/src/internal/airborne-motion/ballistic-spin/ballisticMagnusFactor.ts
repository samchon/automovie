import type { AutoMovieCoreMotionBallistic } from "../../../motion/trajectory/AutoMovieCoreMotionBallistic";
import { AutoMovieCoreAir } from "../../../physics/dynamics/AutoMovieCoreAir";
import { powBinary64 } from "../../binary64/binary64Operations";

/** Prepare the sphere's Magnus force per unit mass and cross product. */
export function ballisticMagnusFactor(
  spin: AutoMovieCoreMotionBallistic.ISpin,
  radius: number,
): number {
  const magnus: number = spin.magnus ?? 1;
  const density: number = spin.density ?? AutoMovieCoreAir.DENSITY;
  if (radius === 0 || magnus === 0 || density === 0) return 0;
  // MuJoCo da8449a, engine_passive.c, mj_viscousForces (Apache-2.0).
  // The spherical ellipsoid has volume 4πr³/3 and no Kutta lift.
  return (magnus *
    density *
    ((4 /
    3) *
    Math.PI *
    powBinary64(radius, 3))) /
    spin.mass;
}

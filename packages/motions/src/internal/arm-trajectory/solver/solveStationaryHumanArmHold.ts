import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import type { ISolved } from "../human-arm-trajectory/ISolved";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import { prepareHumanArmContinuousDuration } from "../timing/prepareHumanArmContinuousDuration";
import type { IHumanArmLaidTrajectoryRead } from "./IHumanArmLaidTrajectoryRead";
import { prepareHumanArmTrajectorySolved } from "./prepareHumanArmTrajectorySolved";

/**
 * Join a stationary prescribed hold to rest on one elbow branch.
 *
 * An independently repaired arrival and departure can reach the same site
 * on opposite sides of the swivel circle. The interpolated hand then leaves
 * the site between accepted knots. Use the interior pose of the current
 * layout. Equal rows force the rate projection to zero both derivatives
 * at the joins. Evaluate the full path on the original obstacle frames.
 *
 * @returns A fully checked transport, or no proposal for the regular solver.
 */
export function solveStationaryHumanArmHold(
  read: IHumanArmLaidTrajectoryRead,
  bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates> = prepareBoundedHumanArmKnotRates(
    read.context,
  ),
  solved: ReturnType<typeof prepareHumanArmTrajectorySolved> = prepareHumanArmTrajectorySolved(
    read.context,
    bounded,
  ),
): ISolved | undefined {
  const { context: c } = read;
  if (c.still || c.open || c.beyond !== undefined || c.sites.length !== 1)
    return undefined;
  const sites = c.sites[0]!;
  const first = sites.findIndex((site) => site !== undefined);
  let last = sites.length - 1;
  while (last >= 0 && sites[last] === undefined) --last;
  if (first <= 0 || last <= first || last >= c.n - 1) return undefined;
  const fixed = sites[first]!;
  // Keep the material path of prepareHumanArmTrajectoryLay, including
  // a zero requested skin distance. A joint-space ramp cannot replace it.
  if (fixed.transportContact || fixed.touch || fixed.skinDistance !== undefined)
    return undefined;
  const frames = c.frames[0]!;
  for (let k = first; k <= last; ++k) {
    const site = sites[k];
    if (frames[k] !== frames[first] || site === undefined || !same(fixed, site))
      return undefined;
  }
  const arm = read.x[0]!;
  const held = arm[Math.floor((first + last) / 2)]!;
  const start = c.times[0]!;
  const end = c.times.at(-1)!;
  const reach = c.times[first]! - start;
  const back = end - c.times[last]!;
  function lay(weight: (ratio: number, steps: number) => number): number[][][] {
    return [
      c.times.map((time, k) => {
        if (k >= first && k <= last) return [...held];
        const entering = k < first;
        const rest = entering ? arm[0]! : arm.at(-1)!;
        const ratio = entering ? (time - start) / reach : (end - time) / back;
        const w = weight(ratio, entering ? first : c.n - 1 - last);
        return rest.map((q, j) => q + (held[j]! - q) * w);
      }),
    ];
  }
  let x = lay(AutoMovieCoreMotionSampling.prepareMinimumJerk().share);
  let rates = bounded(x);
  const duration = prepareHumanArmContinuousDuration(c, () => rates);
  // The minimum-jerk quintic need not fit the joint acceleration limits.
  // Only then try a longer acceleration plateau on the same joint arc.
  if (duration(x) > end - start) {
    x = lay(share);
    rates = bounded(x);
    if (duration(x) > end - start) return undefined;
  }
  if (read.evaluate(x).worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE)
    return undefined;
  return solved(x, rates);
}

function same(a: ISite, b: ISite): boolean {
  return b.rotation !== undefined && a.rotation !== undefined &&
    b.on === undefined && b.freedom === undefined && b.limits === undefined &&
    b.touch === a.touch && b.disc === a.disc && b.skinDistance === a.skinDistance &&
    b.transportContact === a.transportContact &&
    equal(a.point, b.point) && equal(a.contact, b.contact) &&
    equal(a.rotation, b.rotation) && a.rotation.w === b.rotation.w;
}

function equal(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}

/**
 * Symmetric rest-to-rest S-curve. Ramp acceleration over one mean station,
 * at most half the accelerating half-cycle. With ramp width r the velocity
 * peak is A(1/2 - r) = 2 for unit travel. Integrate the trapezoid twice and
 * reflect at mid-travel. The actual fitted quintics are checked separately.
 */
function share(u: number, steps: number): number {
  const r = Math.min(0.25, 1 / steps);
  const t = Math.min(u, 1 - u);
  const p = 4 / (1 - 2 * r) / (6 * r) *
    (t ** 3 - Math.max(0, t - r) ** 3 - Math.max(0, t - 0.5 + r) ** 3);
  return u < 0.5 ? p : 1 - p;
}

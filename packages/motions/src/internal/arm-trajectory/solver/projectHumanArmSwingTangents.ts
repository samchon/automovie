import {
  AutoMovieCoreRomTolerance,
  AutoMovieCoreSwingTwistRange,
} from "@automovie/core";

import { prepareSolveHumanArmShoulder } from "../../arm-placement/prepareSolveHumanArmShoulder";
import type { IContext } from "../human-arm-trajectory-model/IContext";
import { HUMAN_ARM_CHART_SCALE } from "../kinematics/HUMAN_ARM_CHART_SCALE";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";

/**
 * Keep the arm's shared rates tangent at a native shoulder limit. The
 * forward-centred planning disc interpolates radial samples. A swing near
 * its interior can lie on the skeleton's boundary, where clamping playback
 * would introduce a velocity jump. As for a scalar range, keep the inward
 * acceleration and remove only the outward normal component.
 */
export function projectHumanArmSwingTangents(
  context: Pick<IContext, "n" | "setups" | "bounds">,
  x: readonly (readonly (readonly number[])[])[],
  rates: IHumanArmTrajectoryKnotRates,
): void {
  // Balance second-order truncation against round-off on the chart disc.
  const step = HUMAN_ARM_CHART_SCALE * Math.cbrt(Number.EPSILON);
  for (const [a, setup] of context.setups.entries()) {
    if (context.bounds[a]![0] !== null || context.bounds[a]![1] !== null)
      continue;
    const shoulder = prepareSolveHumanArmShoulder(setup);
    const radius = AutoMovieCoreSwingTwistRange.prepareRadius(setup.joint);
    const read = AutoMovieCoreSwingTwistRange.prepareRead(setup.joint);
    function slack(q: readonly number[]): number {
      const { swing, azimuth } = read(shoulder(q));
      return radius(azimuth) - swing;
    }
    for (let k = 1; k + 1 < context.n; ++k) {
      const v = rates.velocities[a]![k]!;
      const acc = rates.accelerations[a]![k]!;
      if (!v[0] && !v[1] && !acc[0] && !acc[1]) continue;
      const point = x[a]![k]!;
      if (slack(point) > AutoMovieCoreRomTolerance) continue;
      const [u, w, twist] = point;
      // Only the direction matters, so omit the common 2h denominator.
      const dx = slack([u! + step, w!, twist!]) -
        slack([u! - step, w!, twist!]);
      const dy = slack([u!, w! + step, twist!]) -
        slack([u!, w! - step, twist!]);
      const length = Math.hypot(dx, dy);
      if (!(length > 0)) continue;
      const nx = dx / length;
      const ny = dy / length;
      const speed = nx * v[0]! + ny * v[1]!;
      const outward = Math.min(0, nx * acc[0]! + ny * acc[1]!);
      v[0]! -= speed * nx;
      v[1]! -= speed * ny;
      acc[0]! -= outward * nx;
      acc[1]! -= outward * ny;
    }
  }
}

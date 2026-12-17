import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import { preparePhysicalIcpPlannerToolsCubic } from "../icp-planner/preparePhysicalIcpPlannerToolsCubic";

export function preparePhysicalDisturbanceFollowSwing(
  swing: Omit<AutoMovieCorePhysicalDisturbanceFollow.ISwing, "at">,
): AutoMovieCorePhysicalDisturbanceFollow.ISwing {
  const cubic = preparePhysicalIcpPlannerToolsCubic({
    duration: swing.end - swing.start,
    initial: swing.from.position,
    initialVelocity: swing.from.velocity,
    final: swing.to,
    finalVelocity: { x: 0, z: 0 },
  });
  return {
    ...swing,
    at: (t) =>
      t >= swing.end
        ? { position: swing.to, velocity: { x: 0, z: 0 } }
        : cubic(t - swing.start),
  };
}

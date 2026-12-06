import type {
  IAutoMovieFootfallPattern,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPhysicalRootLatchedAnchor } from "./IPhysicalRootLatchedAnchor";
import type { IPhysicalRootLatchedSeatingEntry } from "./IPhysicalRootLatchedSeatingEntry";
import type { PhysicalRootLatchedHeading } from "./PhysicalRootLatchedHeading";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";
import { prepareAxisAngle } from "../rotation/quaternion";
import { rotateVector } from "../rotation/quaternion";

/** Prepare the mean yaw the latched stance feet have turned (Pratt et al., M2V2, Section VII-C). */
export function preparePhysicalRootLatchedHeading(
  limbs: readonly IAutoMovieFootfallPattern.ILimb[],
): PhysicalRootLatchedHeading {
  const turn = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return (
    seating: Readonly<Record<string, IPhysicalRootLatchedSeatingEntry>> | undefined,
    planted: Readonly<Record<string, IAutoMovieRigidTransform>> | undefined,
    swinging: readonly string[],
  ): IAutoMovieQuaternion => {
    let sum: number = 0;
    let count: number = 0;
    for (const limb of limbs) {
      const anchor: IPhysicalRootLatchedAnchor | undefined =
      seating?.[limb.bone]?.anchor;
      const goal: IAutoMovieRigidTransform | undefined = planted?.[limb.bone];
      if (swinging.includes(limb.bone) || !anchor || !goal) continue;
      const forward: IAutoMovieVector3 = rotateVector(
        multiply(
          anchor.rotation,
          inverse(goal.rotation),
        ),
        { x: 0, y: 0, z: 1 },
      );
      if (Math.hypot(forward.x, forward.z) <= 0) continue;
      sum += Math.atan2(forward.x, forward.z);
      count += 1;
    }
    return count > 0
      ? turn(((sum / count) * 180) / Math.PI)
      : { x: 0, y: 0, z: 0, w: 1 };
  };
}

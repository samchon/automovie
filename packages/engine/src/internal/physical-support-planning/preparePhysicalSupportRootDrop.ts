import type {
  IAutoMoviePhysicalSupportRootDrop,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  preparePhysicalJointPoint,
} from "../physical-shape-reads/preparePhysicalJointPoint";
import {
  preparePhysicalSupportPoint,
} from "../physical-shape-reads/preparePhysicalSupportPoint";
import type {
  IPhysicalSupportRootDropLimb,
} from "./IPhysicalSupportRootDropLimb";
import { length as lengthVector3 } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function preparePhysicalSupportRootDrop(
  fixed: Pick<
    IAutoMoviePhysicalSupportRootDrop.IInput,
    "profile" | "pattern"
  >,
): (
  input: Omit<
    IAutoMoviePhysicalSupportRootDrop.IInput,
    "profile" | "pattern"
  >,
) => number {
  const limbs: readonly IPhysicalSupportRootDropLimb[] =
    fixed.pattern.limbs.map((limb): IPhysicalSupportRootDropLimb => ({
      bone: limb.bone,
      endpoint: preparePhysicalSupportPoint(
        limb.localPoint,
      ),
      reached: limb.reach !== undefined,
      path: (limb.reach
        ? [limb.reach.root, limb.reach.middle, limb.reach.tip]
        : limb.chain
      ).map((bone: string) =>
        preparePhysicalJointPoint(fixed.profile, bone),
      ),
    }));
  return (
    input: Omit<
      IAutoMoviePhysicalSupportRootDrop.IInput,
      "profile" | "pattern"
    >,
  ): number => {
  /*
   * Compute the unchanged reach-sphere root-lowering request without running
   * endpoint IK whose poses would be discarded. This is a bounded motor intent,
   * never a correction to an actual root.
   */
    let rootDrop: number = 0;
    for (const limb of limbs) {
      const endpoint: IAutoMovieVector3 = limb.endpoint(
        input.targets[limb.bone]!,
      );
      let goal: IAutoMovieVector3 = input.goals[limb.bone] ?? endpoint;
      const path: readonly IAutoMovieVector3[] = limb.path.map((point) =>
        point(input.targets),
      );
      if (limb.reached)
      goal = subtract(
        goal,
        subtract(endpoint, path.at(-1)!),
      );
      const proximal: IAutoMovieVector3 = path[0]!;
      let length: number = 0;
      for (let i: number = 1; i < path.length; i++)
      length += lengthVector3(
        subtract(path[i]!, path[i - 1]!),
      );
      if (!limb.reached)
      length += lengthVector3(
        subtract(endpoint, path.at(-1)!),
      );
      const horizontal: number = Math.hypot(
        goal.x - proximal.x,
        goal.z - proximal.z,
      );
      if (horizontal < length)
      rootDrop = Math.max(
        rootDrop,
        proximal.y -
          goal.y -
          Math.sqrt(length * length - horizontal * horizontal),
      );
    }
    return Math.min(input.maximumRootDrop, Math.max(0, rootDrop));
  };
}

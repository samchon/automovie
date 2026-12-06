import type {
  IAutoMoviePlanPhysicalSupportTargets,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  prepareSolvePhysicalChainTarget,
} from "../physical-joint-targets/prepareSolvePhysicalChainTarget";
import {
  preparePhysicalSupportPoint,
} from "../physical-shape-reads/preparePhysicalSupportPoint";
import type {
  IPlanPhysicalSupportTargetsLimb,
} from "./IPlanPhysicalSupportTargetsLimb";
import {
  preparePhysicalSupportRootDrop,
} from "./preparePhysicalSupportRootDrop";
import { length } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function preparePlanPhysicalSupportTargets(
  fixed: Pick<
    IAutoMoviePlanPhysicalSupportTargets.IInput,
    "profile" | "pattern" | "iterations" | "tolerance"
  >,
): (
  input: Pick<
    IAutoMoviePlanPhysicalSupportTargets.IInput,
    "targets" | "goals" | "maximumRootDrop"
  >,
) => IAutoMoviePlanPhysicalSupportTargets.IResult {
  const drop: ReturnType<
    typeof preparePhysicalSupportRootDrop
  > = preparePhysicalSupportRootDrop(fixed);
  const limbs: readonly IPlanPhysicalSupportTargetsLimb[] =
    fixed.pattern.limbs.map(
      (limb): IPlanPhysicalSupportTargetsLimb => ({
        bone: limb.bone,
        endpoint: limb.chain.at(-1)!,
        point: preparePhysicalSupportPoint(
          limb.localPoint,
        ),
        solve: prepareSolvePhysicalChainTarget({
          profile: fixed.profile,
          chain: limb.chain,
          localPoint: limb.localPoint,
          iterations: fixed.iterations,
          tolerance: fixed.tolerance,
        }),
      }),
    );
  return (
    input: Pick<
      IAutoMoviePlanPhysicalSupportTargets.IInput,
      "targets" | "goals" | "maximumRootDrop"
    >,
  ): IAutoMoviePlanPhysicalSupportTargets.IResult => {
  /*
   * Feed a changed support placement back to bounded joint goals. Root lowering
   * follows the actual chain reach sphere and an explicit posture budget; it
   * never teleports a body or moves the requested support to hide a residual.
   */
    const rootDrop: number = drop(input);
    let targets: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
    Object.entries(input.targets).map(
      ([bone, pose]: [string, IAutoMovieRigidTransform]): [
        string,
        IAutoMovieRigidTransform,
      ] => [
        bone,
        {
          position: { ...pose.position, y: pose.position.y - rootDrop },
          rotation: { ...pose.rotation },
        },
      ],
    ),
  );
    const residuals: Record<string, number> = Object.create(null);
    const observations = limbs.map((limb) => {
    const goal = input.goals[limb.bone] ?? limb.point(input.targets[limb.bone]!);
    const result = limb.solve({ targets, goal });
    targets = result.targets;
    return {
      limb,
      goal,
      pose: targets[limb.endpoint],
      residual: result.residual,
    };
  });
    for (const { limb, goal, pose, residual } of observations) {
      const final = targets[limb.endpoint];
      residuals[limb.bone] = final === pose
      ? residual
      : length(
          subtract(limb.point(final!), goal),
        );
    }
    return { targets, rootDrop, residuals };
  };
}

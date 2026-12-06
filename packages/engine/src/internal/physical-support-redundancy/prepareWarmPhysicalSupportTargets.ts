import type {
  IAutoMovieRigidTransform,
  IAutoMovieWarmPhysicalSupportTargets,
} from "@automovie/interface";

import {
  preparePhysicalJointRelativeRotation,
} from "../physical-joint-targets/preparePhysicalJointRelativeRotation";
import {
  prepareProjectPhysicalJointRotation,
} from "../physical-joint-targets/prepareProjectPhysicalJointRotation";
import {
  prepareSetPhysicalTargetJointRotation,
} from "../physical-joint-targets/prepareSetPhysicalTargetJointRotation";
import type {
  IWarmPhysicalSupportTargetsJoint,
} from "./IWarmPhysicalSupportTargetsJoint";
import {
  prepareResolvePhysicalSupportRedundancy,
} from "./prepareResolvePhysicalSupportRedundancy";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";

export function prepareWarmPhysicalSupportTargets(
  fixed: Omit<
    IAutoMovieWarmPhysicalSupportTargets.IInput,
    "targets" | "before" | "previous"
  >,
): (
  input: Pick<
    IAutoMovieWarmPhysicalSupportTargets.IInput,
    "targets" | "before" | "previous"
  >,
) => Record<string, IAutoMovieRigidTransform> {
  const joints: readonly IWarmPhysicalSupportTargetsJoint[] =
    fixed.joints.flatMap((joint, at): IWarmPhysicalSupportTargetsJoint[] =>
      fixed.selected.includes(joint.child)
        ? [
            {
              relative:
                preparePhysicalJointRelativeRotation(
                  joint,
                ),
              project:
                prepareProjectPhysicalJointRotation(
                  joint,
                ),
              set: prepareSetPhysicalTargetJointRotation(
                joint,
                fixed.descendants[at]!,
              ),
            },
          ]
        : [],
    );
  const resolve: ReturnType<
    typeof prepareResolvePhysicalSupportRedundancy
  > = prepareResolvePhysicalSupportRedundancy(fixed);
  return (
    input: Pick<
      IAutoMovieWarmPhysicalSupportTargets.IInput,
      "targets" | "before" | "previous"
    >,
  ): Record<string, IAutoMovieRigidTransform> => {
  /*
   * Carry the previous local support correction through an authored change
   * instead of selecting a fresh straight-chain bend branch, then return its
   * support-task null space to the authored posture so unconstrained swivel or
   * patch yaw cannot accumulate across steps. The original world endpoints, root
   * intent and ROM remain the fitting constraints.
   */
    let targets: Record<string, IAutoMovieRigidTransform> = {
      ...input.targets,
    };
    for (const { relative, project, set } of joints)
    targets = set(
      targets,
      project(
        multiply(
          multiply(
            relative(input.targets),
            inverse(relative(input.before)),
          ),
          relative(input.previous),
        ),
      ),
    );
    return resolve({ authored: input.targets, seed: targets });
  };
}

import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { preparePhysicalContactBindingAdmission } from "../physical-contact-targets/preparePhysicalContactBindingAdmission";

/**
 * Admit every sampled ownership, effort and world pose before target fitting or
 * native allocation.
 */
export function admitPhysicalTargets(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  admission?: ReturnType<typeof preparePhysicalContactBindingAdmission>,
): void {
  const bones: ReadonlySet<string> = new Set(
    body.profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): string => segment.bone,
    ),
  );
  const joints: ReadonlySet<string> = new Set(
    body.profile.joints.map(
      (joint: IAutoMoviePhysicalJoint): string => joint.id,
    ),
  );
  const supports: ReadonlySet<string> = new Set((
    body.supportTracking?.pattern.limbs ?? []
  ).map((limb): string => limb.bone));
  const recoveries: ReadonlySet<string> = new Set((
    body.balance?.pattern.limbs ?? []
  ).map((limb): string => limb.bone));
  const placement = body.profile.segments.map((segment) => ({
    bone: segment.bone,
    inside: segment.shapes.map((shape) =>
      AutoMovieEnginePhysics.prepareInPhysicalFloorBounds(
        shape,
        input.floorBounds,
      ),
    ),
  }));
  if (body.targets.length === 0) return;
  const admitRelationships = (
    admission ?? preparePhysicalContactBindingAdmission(input.bodies)
  ).forBody(body);
  function strengths(
    values: Record<string, number>,
    names: ReadonlySet<string>,
  ): boolean {
    return Object.entries(values).every(
      ([name, value]: [string, number]): boolean =>
        names.has(name) && value >= 0 && value <= 1,
    );
  }
  for (const [step, target] of body.targets.entries()) {
    if (
      target.strength < 0 ||
      target.strength > 1 ||
      Object.keys(target.segments).length !== body.profile.segments.length
    )
      throw new Error(`${body.id}: invalid target at ${step}`);
    if (target.dynamicSegments !== undefined) {
      const selected: ReadonlySet<string> = new Set(target.dynamicSegments);
      if (
        selected.size !== target.dynamicSegments.length ||
        target.dynamicSegments.some((bone): boolean => !bones.has(bone)) ||
        body.profile.joints.some(
          (joint): boolean => selected.has(joint.parent) && !selected.has(joint.child),
        )
      )
        throw new Error(`${body.id}: invalid dynamic segment subtree at ${step}`);
    }
    admitRelationships(target.bindings, target.pointBounds);
    if (
      target.jointStrength !== undefined &&
      !strengths(target.jointStrength, joints)
    )
      throw new Error(`${body.id}: invalid joint strength at ${step}`);
    if (
      target.releasedJointStrength !== undefined &&
      (!body.releaseOnContact ||
        !strengths(target.releasedJointStrength, joints))
    )
      throw new Error(
        `${body.id}: invalid contact-released joint effort at ${step}`,
      );
    if (
      target.supportStrength !== undefined &&
      !strengths(target.supportStrength, supports)
    )
      throw new Error(
        `${body.id}: invalid planted support strength at ${step}`,
      );
    if (
      target.unavailableSupports !== undefined &&
      (new Set(target.unavailableSupports).size !== target.unavailableSupports.length ||
        target.unavailableSupports.some(
          (bone: string): boolean => !recoveries.has(bone),
        ))
    )
      throw new Error(
        `${body.id}: invalid reserved support endpoint at ${step}`,
      );
    for (const segment of placement) {
      const pose: IAutoMovieRigidTransform | undefined =
        Object.hasOwn(target.segments, segment.bone)
          ? target.segments[segment.bone]
          : undefined;
      if (
        pose === undefined ||
        Math.abs(
          Math.hypot(
            pose.rotation.x,
            pose.rotation.y,
            pose.rotation.z,
            pose.rotation.w,
          ) - 1,
        ) > 1e-6
      )
        throw new Error(
          `${body.id}/${segment.bone}: invalid native target at ${step}`,
        );
      if (
        segment.inside.some((contains) => !contains(pose))
      )
        throw new Error(
          `${body.id}/${segment.bone}: target outside physical floor domain at ${step}`,
        );
    }
  }
}

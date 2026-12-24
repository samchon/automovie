import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieCompilerModel,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanError,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanPoseClamp,
  IAutoMovieHumanPoseProjection,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCanonicalBodyReflectRotation } from "../canonical-body/canonical-body/humanCanonicalBodyReflectRotation";
import { humanParameterError } from "../parameter-resolution/humanParameterError";

/**
 * Apply local axes in table order, then project selected placements into
 * registered Human coordinates. Momentum 2bca5d672cd6 skeleton_state.cpp:86–121.
 * Selection affects output only. Every supplied channel participates in admission.
 */
export function humanKinematics(
  skeleton: IAutoMovieHumanSharedSkeleton,
  table: IAutoMovieHumanJointTable,
  request: IAutoMovieCompilerModel.IKinematics,
): IAutoMovieResult<IAutoMovieHumanPoseProjection, IAutoMovieHumanError, null> {
  const errors: IAutoMovieHumanError[] = [];
  const channels: Map<string, number> = new Map();
  function collect(value: object, prefix: string): void {
    for (const [name, entry] of Object.entries(value)) {
      const field: unknown = entry;
      const path: string = prefix + name;
      if (field === undefined) continue;
      if (typeof field === "object" && field !== null)
        collect(field, path + ".");
      else if (typeof field === "number") channels.set(path, field);
      else errors.push(humanParameterError("measurement", "$.pose." + path, "a finite coordinate", "Invalid pose."));
    }
  }
  collect(request.pose, "");
  const selected: Set<AutoMovieHumanJointName> | null = request.joints
    ? new Set(request.joints)
    : null;
  const posed: IAutoMovieHumanBonePlacement[] = [];
  const clamped: IAutoMovieHumanPoseClamp[] = [];
  const world: Map<AutoMovieHumanJointName, IAutoMovieRigidTransform> = new Map();
  for (const [index, bone] of skeleton.bones.entries()) {
    const parent: IAutoMovieRigidTransform | undefined = bone.parent === null
      ? undefined
      : world.get(bone.parent);
    const position: IAutoMovieVector3 = parent
      ? AutoMovieGeometryVector3.add(
          parent.position,
          AutoMovieGeometryQuaternion.rotateVector(
            parent.rotation,
            bone.rest.translation,
          ),
        )
      : bone.rest.translation;
    let rotation: IAutoMovieQuaternion = parent?.rotation ?? bone.rest.rotation;
    for (const axis of table.joints[index]!.axes) {
      if (axis.unit !== "deg" || !axis.range) continue;
      const requested: number = channels.get(axis.path) ?? 0;
      channels.delete(axis.path);
      const applied: number = Math.max(
        axis.range.min,
        Math.min(axis.range.max, requested),
      );
      if (requested !== applied)
        clamped.push({ path: axis.path, requested, applied });
      if (applied !== axis.neutral)
        rotation = AutoMovieGeometryQuaternion.multiply(
          rotation,
          AutoMovieGeometryQuaternion.prepareAxisAngle(axis.direction)(applied - axis.neutral),
        );
    }
    // Detects arithmetic overflow in posed joint position.
    if (Math.hypot(position.x, position.y, position.z) === Infinity)
      errors.push(humanParameterError("measurement", "$.pose", "finite placements", `Overflow at ${bone.bone}.`));
    world.set(bone.bone, { position, rotation });
    if (!selected || selected.has(bone.bone))
      posed.push({
        bone: bone.bone,
        position: { x: position.z, y: position.y, z: position.x },
        rotation: humanCanonicalBodyReflectRotation(rotation),
      });
  }
  for (const path of channels.keys())
    errors.push(humanParameterError("constraint", "$.pose." + path, "a sourced axis", "No supported range or placement law."));
  for (const [index, joint] of request.joints?.entries() ?? [])
    if (!world.has(joint))
      errors.push(humanParameterError("constraint", "$.joints." + index, "a joint of the selected skeleton", `Missing ${joint}.`));
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: { posed, clamped } };
}

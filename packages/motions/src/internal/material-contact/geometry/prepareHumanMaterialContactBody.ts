import {
  AutoMovieEngineRigidTransform,
  type AutoMovieEnginePhysicsFaceContactTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { requireHumanValidation } from "../../human-refusal-diagnostics/requireHumanValidation";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "./HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IMaterialBodyContact } from "./IMaterialBodyContact";

/**
 * Bind the measured exterior and its finite receiving outline. A read
 * places the selected colliders in the current receiving frame.
 */
export function prepareHumanMaterialContactBody(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
  contact: IMaterialBodyContact,
): (
  bones: IAutoMovieResolvedBones,
  frame: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const bind: AutoMovieEnginePhysicsFaceContactTypes.PrepareShape = contact.success
    ? contact.value
    : requireHumanValidation<never>({
        success: false,
        value: null,
        errors: contact.errors.map((source) => toHumanMotionError({
          kind: "affordance",
          axis: source.path,
          value: source.value,
          reason: source.reason,
          fix: source.fix,
          source,
        }, source.location?.filmTime, source.location?.point, source.severity)),
      });
  const placed = prepareHumanCollidersPlaced(body, names, ({ shapes }) => shapes.map(bind));
  return (bones, frame) => {
    const segments = placed(bones);
    if (segments.length === 0) return undefined;
    const relative = AutoMovieEngineRigidTransform.prepareRelative(frame);
    let best: IAutoMovieMotionHumanContactWindow.IMaterial | undefined;
    for (const { bone, pose, prepared } of segments) {
      const inFace: IAutoMovieRigidTransform = relative(pose);
      for (const query of prepared) {
        const candidate:
          | AutoMovieEnginePhysicsFaceContactTypes.IContact
          | undefined = query(inFace);
        if (
          candidate !== undefined &&
          (best === undefined || candidate.clearance < best.clearance)
        )
          best = { ...candidate, bone, normal: HUMAN_MATERIAL_CONTACT_NORMAL };
      }
    }
    return best;
  };
}

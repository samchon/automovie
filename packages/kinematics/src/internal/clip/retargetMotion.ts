import {
  AutoMovieGeometryHumanoidRomOperations as HumanoidRom,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieHumanoidRetargetProps,
  IAutoMovieMotion,
  IAutoMovieSkeleton,
  IAutoMovieHumanoidRetargetResult as Result,
} from "@automovie/interface";

import type { IRetargetRig } from "./IRetargetRig";
import { pinRetargetLimb } from "./pinRetargetLimb";
import { prepareRetargetRig } from "./prepareRetargetRig";
import { prepareSiteContacts } from "./prepareSiteContacts";
import { validateRetargetRequest } from "./validateRetargetRequest";

/** Carry clinical angles and scale root translations by the rest hips ratio
 * from UniVRM Vrm10Retarget.Retarget (0c9d3359e6). */
export function retargetMotion(
  request: IAutoMovieHumanoidRetargetProps,
): Result {
  const { motion, contacts } = request;
  const errors: IAutoMovieConstraintError[] = [];
  const warnings: IAutoMovieConstraintError[] = [];
  const { required, absent } = validateRetargetRequest(request, errors);
  if (errors.length) return { success: false, value: null, errors };
  const source = prepareRetargetRig(
    request.source,
    request.sourceBinding,
    request.sourceJointAxes,
    request.sourceRestFrames,
    absent,
  );
  const target = prepareRetargetRig(
    request.target,
    request.targetBinding,
    request.targetJointAxes,
    request.targetRestFrames,
  );
  if (!source || !target) {
    for (
      const [label, rig] of
      [["source", source], ["target", target]] as const
    )
      if (!rig) errors.push({
        kind: "topology", domain: "constraint", severity: "error", value: request[label].id,
        path: "$input." + label, reason: "Cannot resolve a standing rig.",
        expected: "Distinct bound bones with valid frames and positive rest height",
        fix: "Check the hips hierarchy, node bindings and clinical frames.",
      });
    return { success: false, value: null, errors };
  }
  const rootScale = request.rootScale ??
    (source.hips > 1e-6 ? target.hips / source.hips : 0);
  // Detect division overflow when deriving rootScale from rest hip heights.
  if (rootScale > 0 && rootScale !== Infinity) {
    // valid scale
  } else
    errors.push({
      kind: "range", domain: "constraint", severity: "error", value: rootScale, path: "$input.rootScale",
      reason: "Root translation needs a positive representable scale.", expected: "A positive scale",
      fix: "Specify rootScale when either rig has hips at ground level.",
    });
  function admit(clip: IAutoMovieMotion, rig: IRetargetRig, skeleton: IAutoMovieSkeleton,
    path: string, findings: IAutoMovieConstraintError[]): void {
    // Both rigs are people, so an unstated limit is that of a person.
    const person: IAutoMovieSkeleton = HumanoidRom.stateHumanoid(skeleton);
    for (const [i, { pose }] of clip.keyframes.entries()) {
      const base = path + ".keyframes[" + i + "].pose";
      const result = Rig.validatePose(
        pose,
        person,
        HumanoidRom.HUMANOID_REST_FRAMES,
      );
      // Use the prepared rig's clinical axes for skeletal ROM.
      if (!result.success)
        for (const error of result.errors)
          if (error.kind !== "rom" || !error.path.startsWith("$input.joints"))
            findings.push({ ...error, path: error.path.replace("$input", base) });
      for (const [j, joint] of pose.joints.entries())
        rig.admit(joint, base + ".joints[" + j + "]", findings);
    }
  }
  admit(motion, source, request.source, "$input.motion", errors);
  if (errors.length) return { success: false, value: null, errors };
  const carried: IAutoMovieMotion = {
    ...motion,
    id: request.id ?? motion.id + ":to:" + request.target.id,
    skeleton: request.target.id,
    keyframes: motion.keyframes.map((frame) => ({
      ...frame,
      pose: {
        ...frame.pose,
        skeleton: request.target.id,
        root: frame.pose.root
          ? {
              ...frame.pose.root,
              translation: V.scale(frame.pose.root.translation, rootScale),
            }
          : null,
        joints: source.fold(frame.pose.joints),
      },
    })),
  };
  const enabled = contacts?.enabled !== false;
  const pinned = enabled
    ? pinRetargetLimb(
        request,
        source,
        target,
        carried,
        rootScale,
        warnings,
        errors,
      )
    : carried;
  const corrected = enabled && !errors.length && contacts?.sites?.length ? prepareSiteContacts({
    skeleton: request.target, jointAxes: target.description.jointAxes,
    restFrames: target.description.restFrames,
  }, contacts, warnings, errors)(pinned) : { motion: pinned, contacts: [] };
  admit(corrected.motion, target, request.target, "$input", errors);
  const useContacts = enabled && !errors.length;
  if (errors.length) {
    const fallback: IAutoMovieConstraintError[] = [];
    admit(carried, target, request.target, "$input", fallback);
    if (fallback.length)
      return { success: false, value: null, errors, warnings };
  }
  const value: Result.IValue = {
    motion: useContacts ? corrected.motion : carried,
    contacts: useContacts ? corrected.contacts : [],
    characterization: {
      source: source.description,
      target: target.description,
      rootScale,
      facing: "preserve-authored",
      romPolicy: "target-override-then-default-humanoid",
      contactPolicy: useContacts ? "pin-source-contacts" : "carry-joint-angles",
      requiredBones: required,
    },
  };
  return errors.length
    ? { success: false, value, errors, warnings }
    : { success: true, value, warnings };
}

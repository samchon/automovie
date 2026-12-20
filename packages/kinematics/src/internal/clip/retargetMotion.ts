import { AutoMovieGeometryRomTolerance, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieConstraintError,
  IAutoMovieHumanoidRetargetProps,
  IAutoMovieHumanoidRetargetResult as Result,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRetargetRig } from "./IRetargetRig";
import { pinRetargetLimb } from "./pinRetargetLimb";
import { prepareRetargetRig } from "./prepareRetargetRig";

export function retargetMotion(request: IAutoMovieHumanoidRetargetProps): Result {
  const { motion, contacts } = request;
  const source: IRetargetRig | null = prepareRetargetRig(request.source, request.sourceBinding,
    request.sourceJointAxes, request.sourceRestFrames);
  const target: IRetargetRig | null = prepareRetargetRig(request.target, request.targetBinding,
    request.targetJointAxes, request.targetRestFrames);
  function error(kind: IAutoMovieConstraintError["kind"], value: string | number,
    reason: string): IAutoMovieConstraintError {
    return {
      kind, domain: "constraint", severity: "error", value, path: "motion", reason,
      expected: "a compatible target rig and feasible pose",
      fix: "Check the semantic bone binding, joint limits and contact interval.",
    };
  }
  const required: Bone[] = [...new Set<Bone>([
    "hips", "spine", "head", "leftUpperArm", "leftLowerArm", "leftHand",
    "rightUpperArm", "rightLowerArm", "rightHand", "leftUpperLeg", "leftLowerLeg",
    "leftFoot", "rightUpperLeg", "rightLowerLeg", "rightFoot", ...(request.requiredBones ?? []),
  ])];
  if (!source || !target || motion.skeleton !== request.source.id || !motion.keyframes.length)
    return { success: false, value: null, errors: [error("topology", motion.id, "The clip and its rig do not match.")] };
  const errors: IAutoMovieConstraintError[] = [];
  const warnings: IAutoMovieConstraintError[] = [];
  for (const bone of required)
    if (!source.description.boneMap[bone] || !target.description.boneMap[bone])
      errors.push(error("topology", bone, "A required semantic bone is missing."));
  const rootScale: number = request.rootScale ?? target.hips / source.hips;
  if (!(rootScale > 0 && Number.isFinite(rootScale))) errors.push(error("range", rootScale, "Invalid root scale."));
  if (errors.length) return { success: false, value: null, errors };
  const carried: IAutoMovieMotion = {
    ...motion, id: request.id ?? motion.id, skeleton: request.target.id,
    keyframes: motion.keyframes.map((frame) => ({
      ...frame, pose: {
        ...frame.pose, skeleton: request.target.id,
        root: frame.pose.root ? { ...frame.pose.root, translation: V.scale(frame.pose.root.translation, rootScale) } : null,
        joints: frame.pose.joints.filter((joint) => target.description.boneMap[joint.bone] !== undefined),
      },
    })),
  };
  function admit(keys: readonly IAutoMovieKeyframe[], rig: IRetargetRig): void {
    for (const [i, frame] of keys.entries()) {
      if (!(frame.time >= 0 && frame.time <= motion.duration && (!i || frame.time > keys[i - 1]!.time)))
        errors.push(error("temporal", frame.time, "The authored keys do not form an increasing timeline."));
      for (const joint of frame.pose.joints) {
        const amount: number = rig.excess(joint);
        if (!(amount <= AutoMovieGeometryRomTolerance))
          errors.push({ ...error("rom", joint.bone, "The target pose exceeds its range."), overshoot: amount });
      }
    }
  }
  admit(carried.keyframes, target);
  if (errors.length) return { success: false, value: null, errors };
  const fallback: Result.IValue = {
    motion: carried, contacts: [], characterization: {
      source: source.description, target: target.description, rootScale, facing: "preserve-authored",
      romPolicy: "target-override-then-default-humanoid", contactPolicy: "carry-joint-angles",
      requiredBones: required,
    },
  };
  if (contacts?.enabled === false) return { success: true, value: fallback };
  if (contacts?.sites?.length) return { success: false, value: fallback, errors: [
    error("coverage", motion.id, "Site correction needs a solved target socket trajectory."),
  ] };
  const frames: ReturnType<IRetargetRig["frames"]>[] = motion.keyframes.map((key) => source.frames(key.pose));
  const pinned: IAutoMovieKeyframe[] = carried.keyframes.map((frame) =>
    ({ ...frame, pose: { ...frame.pose, joints: [...frame.pose.joints] } }));
  const tolerance: number = contacts?.tolerance ?? 0.02;
  const speed: number = contacts?.plantSpeed ?? 0.15;
  function hold(bone: Bone, from: number, until: number): void {
    const point: IAutoMovieVector3 | undefined = frames[from]?.get(bone)?.position;
    if (!point || from > until) {
      errors.push(error("coverage", bone, "A contact does not start at an available source key."));
      return;
    }
    const anchor: IAutoMovieVector3 = V.scale(point, rootScale);
    for (let i: number = from; i <= until; i++) {
      const miss: number = pinRetargetLimb(target!, request.target, pinned[i]!.pose, bone, anchor, tolerance * rootScale);
      if (miss > tolerance * rootScale) warnings.push({
        ...error("physics", bone, "The target limb cannot reach its mapped contact within tolerance."),
        severity: "warning", overshoot: miss - tolerance * rootScale, location: { filmTime: pinned[i]!.time },
      });
    }
  }
  if (contacts?.plants !== undefined) {
    for (const plant of contacts.plants) {
      const start: number = pinned.findIndex((key) => key.time === plant.start);
      const end: number = pinned.findIndex((key) => key.time >= (plant.release ?? Infinity));
      if (plant.release !== undefined && !(plant.release > plant.start && plant.release <= motion.duration))
        errors.push(error("temporal", plant.release, "Invalid release time."));
      else hold(plant.foot, start, end < 0 ? pinned.length - 1 : end - 1);
    }
  } else for (const foot of ["leftFoot", "rightFoot"] as const) {
    let first: number = -1;
    let previous: IAutoMovieVector3 | undefined;
    for (const [i, frame] of frames.entries()) {
      const p: IAutoMovieVector3 = frame.get(foot)!.position;
      const ground: number = typeof contacts?.groundY === "function"
        ? contacts.groundY(p.x, p.z) : contacts?.groundY ?? source.floor;
      const grounded: boolean = Math.abs(p.y - ground) <= tolerance;
      const planted: boolean = grounded && previous !== undefined &&
        V.distance(p, previous) <= speed * (pinned[i]!.time - pinned[i - 1]!.time);
      if (planted && first < 0) first = i - 1;
      if (!planted && first >= 0) { hold(foot, first, i - 1); first = -1; }
      previous = grounded ? p : undefined;
    }
    if (first >= 0) hold(foot, first, pinned.length - 1);
  }
  for (const hand of contacts?.hands ?? []) {
    const start: number = pinned.findIndex((key) => key.time === hand.start);
    const end: number = pinned.findIndex((key) => key.time === hand.end);
    hold(hand.hand, start, end);
  }
  admit(pinned, target);
  if (errors.length) return { success: false, value: fallback, errors, warnings };
  return { success: true, value: {
    ...fallback, motion: { ...carried, keyframes: pinned },
    characterization: { ...fallback.characterization, contactPolicy: "pin-source-contacts" },
  }, warnings };
}

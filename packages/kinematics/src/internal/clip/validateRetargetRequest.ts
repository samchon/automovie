import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryModelValidationOperations as Model,
  AutoMovieGeometryViolationCollector as Collector,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieConstraintError,
  IAutoMovieHumanoidRetargetProps,
  IAutoMoviePlantChain,
} from "@automovie/interface";

import { contactSiteChain } from "./contactSiteChain";
import { validateSites } from "./validateSites";

const carriers = new Set<Bone>(["chest", "upperChest", "neck", "leftShoulder", "rightShoulder"]);

/** Admit the static plan before sampling either terrain or support callbacks. */
export function validateRetargetRequest(
  request: IAutoMovieHumanoidRetargetProps,
  errors: IAutoMovieConstraintError[],
): { required: Bone[]; absent: Set<Bone> } {
  const { motion, source, target, contacts } = request;
  const { duration, keyframes } = motion;
  const needed = new Set<Bone>(["hips", ...(request.requiredBones ?? [])]);
  const check = new Collector();
  function requireChain(chain: IAutoMoviePlantChain): void {
    needed.add(chain.upper).add(chain.lower).add(chain.effector);
  }
  if (motion.skeleton !== source.id)
    check.push("type", "$input.motion.skeleton", source.id, motion.skeleton);
  if (!Number.isFinite(duration) || duration <= 0)
    check.push("range", "$input.motion.duration", "a finite positive duration", duration);
  if (keyframes.length < 2)
    check.push("temporal", "$input.motion.keyframes", "at least two keys", keyframes.length);
  const times = new Set<number>();
  for (const [i, {time, pose, easing, bezier}] of keyframes.entries()) {
    const path = "$input.motion.keyframes[" + i + "]";
    for (const { bone } of pose.joints) needed.add(bone);
    times.add(time);
    if (!(time >= 0 && time <= duration && (!i || time > keyframes[i - 1]!.time)))
      check.push("temporal", path + ".time", "increasing times inside the clip", time);
    if (easing === "cubicBezier" ? !bezier || bezier.length !== 4 ||
        !bezier.every((n, j) => Number.isFinite(n) && (j % 2 || (n >= 0 && n <= 1))) : bezier !== null)
      check.push("range", path + ".bezier", "finite cubic controls with time in [0, 1] for cubicBezier only", bezier);
  }
  if (contacts && contacts.enabled !== false) {
    function range(path: string, value: number | undefined, max = Infinity): void {
      if (value !== undefined && !(Number.isFinite(value) && value >= 0 && value <= max))
        check.push("range", "$input.contacts." + path, "a finite value in [0, " + max + "]", value);
    }
    range("tolerance", contacts.tolerance);
    if (contacts.plants === undefined) {
      range("plantSpeed", contacts.plantSpeed);
      if (typeof contacts.groundY === "number" && !Number.isFinite(contacts.groundY))
        check.push("range", "$input.contacts.groundY", "a finite ground height", contacts.groundY);
    }
    const released = new Map<Bone, number>();
    for (const [i, {foot, start, release}] of (contacts.plants ?? []).entries()) {
      const path = "plants[" + i + "]";
      requireChain(contactSiteChain(foot === "leftFoot" ? "ballLeft" : "ballRight"));
      range(path + ".release", release, duration);
      if (release !== undefined && release <= start)
        check.push("temporal", "$input.contacts." + path + ".release", "release after the start", release);
      const previous = released.get(foot) ?? 0;
      if (!times.has(start) || start < previous)
        check.push("temporal", "$input.contacts." + path + ".start", "an authored key after any previous hold", start);
      released.set(foot, Math.max(previous, release ?? Infinity));
    }
    for (const [i, {hand, start, end}] of (contacts.hands ?? []).entries()) {
      const path = "hands[" + i + "]";
      if (contacts.plants && (hand === "leftFoot" || hand === "rightFoot"))
        check.push("type", "$input.contacts." + path + ".hand", "an effector distinct from the feet", hand);
      range(path + ".start", start, duration);
      range(path + ".end", end, duration);
      if (end < start) check.push("temporal", "$input.contacts." + path + ".end", "end at or after start", end);
    }
    if (contacts.sites) {
      for (const {site} of contacts.sites) requireChain(contactSiteChain(site));
      validateSites(contacts, target, duration, errors);
    }
  }
  const absent = new Set<Bone>();
  const sourceNames = new Set(source.bones.map(row => row.bone));
  const targetNames = new Set(target.bones.map(row => row.bone));
  // Set traversal also visits the children of a chain of missing carriers.
  for (const bone of needed) {
    if (!carriers.has(bone) || !sourceNames.has(bone) || targetNames.has(bone) ||
        request.requiredBones?.includes(bone)) continue;
    absent.add(bone);
    for (const child of source.bones) if (child.parent === bone) needed.add(child.bone);
  }
  const required = [...needed].filter(bone => !absent.has(bone))
    .sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
  for (const label of ["source", "target"] as const) {
    const path = "$input." + label;
    const names = label === "source" ? sourceNames : targetNames;
    const binding = request[`${label}Binding`];
    const seen = new Set<Bone>();
    for (const [i, {bone, parent, rest, axes}] of request[label].bones.entries()) {
      const base = path + ".bones[" + i + "]";
      if (seen.has(bone)) check.push("type", base + ".bone", "a unique bone", bone);
      seen.add(bone);
      if (parent !== null && !names.has(parent)) check.push("type", base + ".parent", "a declared parent", parent);
      for (const key of ["translation", "scale", "rotation"] as const)
        for (const [axis, value] of Object.entries(rest[key]))
          if (!Number.isFinite(value)) check.push("type", base + ".rest." + key + "." + axis, "a finite scalar", value);
      Model.validateTransformScalars({transform: rest, path: base + ".rest", label, collector: check});
      if (axes)
        for (const issue of K.validateClinicalJointAxesBasis(axes, base + ".axes"))
          check.push("range", issue.path, issue.expected, issue.value);
    }
    for (const [name, axes] of Object.entries(request[`${label}JointAxes`] ?? {}))
      if (axes)
        for (const issue of K.validateClinicalJointAxesBasis(axes, path + "JointAxes." + name))
          check.push("range", issue.path, issue.expected, issue.value);
    for (const bone of required) {
      if (!names.has(bone)) check.push("type", path + '.bones["' + bone + '"]', "a required semantic bone", bone);
      if (binding && !binding.boneMap[bone]?.trim())
        check.push("type", path + "Binding.boneMap." + bone, "a concrete node identifier", binding.boneMap[bone]);
    }
  }
  const result = check.toValidation();
  if (!result.success) errors.push(...result.errors);
  return { required, absent };
}

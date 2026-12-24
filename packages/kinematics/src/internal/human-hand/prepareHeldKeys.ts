import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as DefaultRom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import { prepareDigitSolver } from "../human-digit/prepareDigitSolver";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { handSite } from "../human-goals/handSite";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { admitHandCustody } from "./admitHandCustody";
import { digitChains } from "./digitChains";
import { handPrecision } from "./handPrecision";
import { heldPad } from "./heldPad";
import type { prepareHandKeys } from "./prepareHandKeys";

/** A rigid grip carries both stops. Solve the pad once in the entered wrist frame. */
export function prepareHeldKeys(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "handDriveHeld" }>["props"],
  times: ReadonlyMap<string, number>,
  entry: Reader.ISubject,
  entered: readonly IAutoMovieJointPose[],
  pinch?: { length: number; width: number },
): ReturnType<typeof prepareHandKeys> {
  const { prop, side, by, start, time, holdEnd, end } = props;
  const custody = admitHandCustody(context, row, props);
  if (!custody.success) return custody;
  const rig = context.rigs.get(row.performer);
  const from = times.get(start), to = times.get(time);
  if (!rig?.resolve || !rig.skeleton || !custody.value || from === undefined || to === undefined ||
      to > row.interval.end)
    return motionFailure("motion.hand", "service", prop, "a held joint with a visible forward stop",
      "The pad needs the entered wrist and the joint's full excursion.", [row.action, prop]);
  const pose = { skeleton: rig.skeleton.id, root: null, joints: [...entered] };
  const bones = rig.resolve(pose);
  const grip = rigSite(rig, bones, custody.value.site);
  const digit = heldPad(by.digit);
  const pad = rigSite(rig, bones, handSite(side, digit));
  const root = grip && Rigid.prepareCompose(grip)(custody.value.frame);
  const opening = root &&
    context.props.drives?.at(prop, by.site, { filmSecond: from }, root);
  const stop = root &&
    context.props.drives?.at(prop, by.site, { filmSecond: to }, root);
  if (!opening || !stop || !pad)
    return motionFailure("motion.hand", "reference", by.site, "the moving contact and the entered pad",
      "The held digit cannot read both stops on this prop.", [row.action, prop, by.site]);
  // Fall back to the endpoint budget used by prepareLimbFit only in the
  // absence of a more specific contact.point on this action.
  const precision = row.defaults.some((item) => item.key === "contact.point")
    ? handPrecision(row)
    : undefined;
  if (precision && !precision.success) return precision;
  const tolerance = precision?.value.metres ?? 0.001;
  const solver = prepareDigitSolver(rig, side, digit, tolerance);
  if (!solver.success) return solver;
  const local = Rigid.prepareLocalPoint(opening)(pad.position);
  const material = [local];
  // A measured pinch has two faces and a finite run along its local X.
  // Bind one material point reachable at both stops. A free offset outside
  // the grip otherwise sweeps the pad around a fictitious lever arm.
  if (pinch) {
    const { length, width } = pinch;
    material.length = 0;
    const extent = length / 2;
    const near = local.y < 0 ? -width / 2 : width / 2;
    for (
      const x of
      new Set([Math.max(-extent, Math.min(extent, local.x)), 0, -extent, extent])
    )
      for (const y of [near, -near]) material.push({ x, y, z: 0 });
    const clampedZ = Math.max(-extent, Math.min(extent, local.z));
    for (const z of new Set([clampedZ, 0, -extent, extent])) {
      for (
        const x of
        new Set([
          Math.max(-extent, Math.min(extent, local.x)),
          0,
          -extent,
          extent,
        ])
      ) {
        material.push({ x, y: 0, z });
      }
    }
  }
  const open = Rigid.preparePoint(opening);
  const closed = Rigid.preparePoint(stop);
  const digitBones = digitChains(side)[by.digit];
  const digitSet = new Set<string>(digitBones);
  const bodyGeo = rig.geometry ?? rig.segments ?? rig.profile;
  const selfPairs = bodyGeo
    ? preparePairs(bodyGeo, null, digitSet, true)
    : undefined;
  const selfSlots = bodyGeo
    ? bodyGeo.segments.filter((s) => s.shapes.length).map(({ bone }) => ({
        bone,
        index: Index[bone as Bone],
      }))
    : [];
  const clearLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;
  const scanners = digitBones.map((bone) => {
    const constraint = rig.skeleton!.bones.find((item) => item.bone === bone)?.constraint ?? DefaultRom[bone];
    return {
      bone,
      scan: constraint ? Rom.prepareScanJointRom(bone, constraint) : null,
    };
  });
  const evalDigitPose = (
    jointsList: readonly IAutoMovieJointPose[],
  ): { selfDepth: number; romExcess: number } => {
    let romExcess = 0;
    const byBone = new Map(jointsList.map((j) => [j.bone, j]));
    for (const { bone, scan } of scanners) {
      const joint = byBone.get(bone);
      if (scan && joint) {
        scan(joint, (_axis, _actual, excess) => {
          if (excess > romExcess) romExcess = excess;
        });
      }
    }
    let selfDepth = 0;
    if (selfPairs) {
      const resolved = rig.resolve!({ ...pose, joints: [...jointsList] });
      const frames = new Map<string, Frame>();
      for (const { bone, index } of selfSlots) {
        const b = resolved[index];
        if (b) frames.set(bone, Rigid.bone(b));
      }
      selfDepth = selfPairs(frames, frames)?.depth ?? 0;
    }
    return { selfDepth, romExcess };
  };
  let residual = Infinity;
  let entryFit: readonly IAutoMovieJointPose[] | undefined;
  let stopFit: readonly IAutoMovieJointPose[] | undefined;
  let bestScore = Infinity;
  const rootDigitBone = digitBones[0]!;
  const seedOffsets: readonly (readonly [number, number] | undefined)[] = [
    undefined,
    [0, -25],
    [0, 25],
    [20, -25],
    [20, 25],
    [0, -40],
    [0, 40],
  ];
  const interpSpan = (
    aList: readonly IAutoMovieJointPose[],
    bMap: ReadonlyMap<string, IAutoMovieJointPose>,
  ): { selfDepth: number; romExcess: number } => {
    let maxSelf = 0;
    let maxRom = 0;
    for (const u of [0.25, 0.5, 0.75]) {
      const sample = aList.map((j) => {
        if (!digitSet.has(j.bone)) return j;
        const e = bMap.get(j.bone);
        if (!e) return j;
        return {
          bone: j.bone,
          flexion: (j.flexion ?? 0) + ((e.flexion ?? 0) - (j.flexion ?? 0)) * u,
          abduction: (j.abduction ?? 0) + ((e.abduction ?? 0) - (j.abduction ?? 0)) * u,
          twist: (j.twist ?? 0) + ((e.twist ?? 0) - (j.twist ?? 0)) * u,
        };
      });
      const ev = evalDigitPose(sample);
      if (ev.selfDepth > maxSelf) maxSelf = ev.selfDepth;
      if (ev.romExcess > maxRom) maxRom = ev.romExcess;
    }
    return { selfDepth: maxSelf, romExcess: maxRom };
  };
  const seededPose = (offset: readonly [number, number] | undefined) => {
    if (!offset) return pose;
    const [dFlex, dAbd] = offset;
    const baseMap = new Map(entered.map((j) => [j.bone, j]));
    const cur = baseMap.get(rootDigitBone);
    baseMap.set(rootDigitBone, {
      bone: rootDigitBone,
      flexion: (cur?.flexion ?? 0) + dFlex,
      abduction: (cur?.abduction ?? 0) + dAbd,
      twist: cur?.twist ?? 0,
    });
    return { ...pose, joints: [...baseMap.values()] };
  };
  const hasEntryRamp = (times.get("start") ?? from) < from;
  for (const offset of seedOffsets) {
    if (bestScore === 0) break;
    const startPose = seededPose(offset);
    for (const point of material) {
      const first = point === local && !offset
        ? undefined
        : solver.value(startPose, open(point));
      if (first && first.residual > tolerance) {
        residual = Math.min(residual, first.residual);
        continue;
      }
      const initial = new Map(entered.map((joint) => [joint.bone, joint]));
      for (const joint of first?.joints ?? []) initial.set(joint.bone, joint);
      const startJoints = [...initial.values()];
      const last = solver.value(
        { ...pose, joints: startJoints },
        closed(point),
      );
      residual = Math.min(residual, last.residual);
      if (last.residual > tolerance) continue;
      const stopMap = new Map(initial);
      for (const joint of last.joints) stopMap.set(joint.bone, joint);
      const endJoints = [...stopMap.values()];
      const evStart = evalDigitPose(startJoints);
      const evSpan = interpSpan(startJoints, stopMap);
      const evEnd = evalDigitPose(endJoints);
      const evEntry = first && hasEntryRamp
        ? interpSpan(entered, initial)
        : { selfDepth: 0, romExcess: 0 };
      const maxSelf = Math.max(
        evStart.selfDepth,
        evSpan.selfDepth,
        evEnd.selfDepth,
        evEntry.selfDepth,
      );
      const maxRom = Math.max(
        evStart.romExcess,
        evSpan.romExcess,
        evEnd.romExcess,
        evEntry.romExcess,
      );
      const score = Math.max(0, maxSelf - clearLimit) * 1000 +
        Math.max(0, maxRom - Rom.ROM_TOLERANCE);
      if (score < bestScore) {
        bestScore = score;
        entryFit = first?.joints;
        stopFit = last.joints;
        if (score === 0) break;
      }
    }
  }
  if (!stopFit)
    return motionFailure("motion.hand", "reach", residual, `at most ${tolerance} m of pad error`,
      "No material point on the grip is reachable at both stops.", [row.action, prop, by.site]);
  function angles(
    fit: readonly IAutoMovieJointPose[],
  ): IAutoMovieMotionHumanPosture["joints"] {
    const result: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of fit)
      result[joint.bone] =
      [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    return result;
  }
  const joints = angles(stopFit);
  const initial = angles(entryFit ?? []);
  function key(
    at: string,
    angles: typeof joints,
  ): IAutoMovieMotionHumanPartPoseKeys.IKey<string> {
    return {
      time: at,
      stop: true,
      posture: {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        limbs: {},
        joints: angles,
      },
    };
  }
  const keys = [key(start, initial), key(time, joints)];
  if (entryFit && (times.get("start") ??
    from) < from)
    keys.unshift(key("start", {}));
  if (to !== times.get(holdEnd)) keys.push(key(holdEnd, joints));
  keys.push(key(end, initial));
  const track = poseKeys(
    row,
    { frame: "entry", channels: [`${side}Hand`], keys },
    entry.root,
    entered,
    digitChains(side)[by.digit],
    Sampling.prepareMinimumJerk(),
  );
  // Detect overflow in curve rate arithmetic.
  if (
    !track ||
    [...track.rates.values()].some((rate) => Math.abs(rate) === Infinity)
  )
    return motionFailure("motion.hand", "timing", time, "a representable drive and return",
      "The digit curve has invalid timing or rates.", [row.action, prop]);
  return { success: true, value: track };
}

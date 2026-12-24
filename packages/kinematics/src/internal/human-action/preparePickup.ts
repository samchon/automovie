import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as DefaultRom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IArmTrack } from "../human-custody/IArmTrack";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { digitChains } from "../human-hand/digitChains";
import type { IRig } from "../performance/retainedRigs";
import { prepareArmPath } from "./prepareArmPath";
import type { prepareLimbFit } from "./prepareLimbFit";

/** Fit the grip once. Before contact the free arm travels in clinical coordinates. */
export function preparePickup(
  track: IArmTrack,
  rig: IRig,
  grip: Frame,
  bind: typeof prepareLimbFit,
): IGoalTrack["pickup"] {
  const { pickup, side, start, end, action } = track;
  const { skeleton, resolve } = rig;
  if (!pickup || !rig.human || !skeleton || !resolve) return;
  const { opening, closure, clearProp } = pickup;
  let closurePose: IAutoMoviePose | undefined = pickup.fitted;
  if (!closurePose) {
    const arm = [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`] as const;
    const elbow = Index[arm[1]];
    const middle = closure.bones?.[elbow];
    const target = track.at({ filmSecond: end }, closure);
    const fit = bind(rig, `${side}Arm`);
    if (!middle || !closure.bones || !target || !fit) return;
    const wrist = Rigid.prepareParent(grip)(target);
    const result = fit(
      closure.root,
      closure.motion?.pose ?? { skeleton: skeleton.id, root: null, joints: [] },
      closure.bones,
      {
        point: wrist.position,
        rotation: wrist.rotation,
        reach: "exact",
        bend: track.bend?.({ filmSecond: end }, closure, target) ?? Rigid.preparePoint(closure.root)(middle.worldPosition),
        contact: grip.position,
      },
      action,
    );
    // An unavailable closure cannot authorize a joint path. Preserve the
    // original world-space request and its diagnostic at the sampled time.
    if (!result.success) return;
    closurePose = result.value.pose;
  }

  let bow: { readonly abduction?: number; readonly flexion?: number } | undefined;
  const geometry = rig.geometry ?? rig.segments ?? rig.profile;
  const hasClearProp = !!(clearProp && clearProp.shapes.length > 0);
  if (geometry && geometry.segments.length > 0) {
    const armBones = new Set<string>([
      `${side}UpperArm`,
      `${side}LowerArm`,
      `${side}Hand`,
    ]);
    for (const chain of Object.values(digitChains(side))) {
      for (const bone of chain) armBones.add(bone);
    }
    const selfPairs = preparePairs(geometry, null, armBones, true);
    const selfSlots = geometry.segments
      .filter((seg) => seg.shapes.length > 0)
      .map(({ bone }) => ({ bone, index: Index[bone as Bone] }));
    const selfLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;
    const readers = hasClearProp
      ? geometry.segments
        .filter((seg) => armBones.has(seg.bone) && seg.shapes.length > 0)
        .map((seg) => ({
          index: Index[seg.bone as Bone],
          checks: seg.shapes.flatMap((shape) =>
            clearProp!.shapes.map((propShape) => Physics.preparePhysicalShapePairDistance(shape, propShape)),
          ),
        }))
      : [];
    const upperBone: Bone = `${side}UpperArm`;
    const upperItem = skeleton.bones.find((b) => b.bone === upperBone);
    const upperConstraint = upperItem?.constraint ?? DefaultRom[upperBone];
    const upperScan = upperConstraint
      ? Rom.prepareScanJointRom(upperBone, upperConstraint)
      : null;
    const basePose = opening.motion?.pose ??
      { skeleton: skeleton.id, root: null, joints: [] };
    const toWorld = Rigid.prepareCompose(opening.root);
    const margin = Film.FILM_RIGID * 0.9;
    const steps = hasClearProp ? 32 : 8;
    const isClear = (abduction: number, flexion: number): boolean => {
      const candidate = abduction !== 0 || flexion !== 0
        ? { abduction, flexion }
        : undefined;
      const path = prepareArmPath(
        side,
        rig,
        start,
        end,
        opening.motion?.pose,
        closurePose,
        grip.position,
        false,
        false,
        false,
        undefined,
        candidate,
      );
      for (let k = 1; k < steps; ++k) {
        const t = start + (end - start) * (k / steps);
        const sample = path(t, basePose, opening.root);
        if (upperScan) {
          const upperJoint = sample.pose.joints.find(
            (j) => j.bone === upperBone,
          );
          if (upperJoint) {
            let romFail = false;
            upperScan(upperJoint, (_axis, _actual, excess) => {
              if (excess > Rom.ROM_TOLERANCE) romFail = true;
            });
            if (romFail) return false;
          }
        }
        const frames = new Map<string, Frame>();
        for (const { bone, index } of selfSlots) {
          const b = sample.bones[index];
          if (b) frames.set(bone, Rigid.bone(b));
        }
        const selfDepth = selfPairs(frames, frames)?.depth ?? 0;
        if (selfDepth > selfLimit) return false;
        if (hasClearProp) {
          for (const { index, checks } of readers) {
            const bone = sample.bones[index];
            if (!bone) continue;
            const boneFrame = toWorld(Rigid.bone(bone));
            for (const dist of checks) {
              if (dist(boneFrame, clearProp!.frame) < -margin) return false;
            }
          }
        }
      }
      return true;
    };
    if (!isClear(0, 0)) {
      const probes: { readonly abduction: number; readonly flexion: number; readonly norm: number }[] = [];
      if (hasClearProp) {
        for (const a of [0, 15, 30, 45, 60, -15, -30]) {
          for (const f of [0, -15, -30, -45, 15, 30]) {
            if (a === 0 && f === 0) continue;
            probes.push({ abduction: a, flexion: f, norm: Math.hypot(a, f) });
          }
        }
        probes.sort((x, y) => x.norm - y.norm);
      } else {
        for (const a of [5, 10, 20, 35, 50]) {
          probes.push({ abduction: a, flexion: 0, norm: a });
        }
      }
      let found: { readonly abduction: number; readonly flexion: number } | undefined;
      for (const probe of probes) {
        if (isClear(probe.abduction, probe.flexion)) {
          found = probe;
          break;
        }
      }
      if (found) {
        let lo = 0;
        let hi = 1;
        let best = found;
        for (let iter = 0; iter < 8; ++iter) {
          const mid = (lo + hi) / 2;
          const a = found.abduction * mid;
          const f = found.flexion * mid;
          if (isClear(a, f)) {
            best = { abduction: a, flexion: f };
            hi = mid;
          } else {
            lo = mid;
          }
        }
        bow = best;
      }
    }
  }
  return prepareArmPath(
    side,
    rig,
    start,
    end,
    opening.motion?.pose,
    closurePose,
    grip.position,
    false,
    false,
    false,
    undefined,
    bow,
  );
}

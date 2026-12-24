import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as DefaultRom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IArmTrack } from "../human-custody/IArmTrack";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { digitChains } from "../human-hand/digitChains";
import { motionFailure } from "../motion/motionFailure";
import type { Rigs } from "../performance/retainedRigs";
import { prepareArmPath } from "./prepareArmPath";
import { prepareLimbFit } from "./prepareLimbFit";
import { preparePickup } from "./preparePickup";

/** Invert the measured hand-to-grip transform once for each moving grip. */
export function prepareGripGoals(
  tracks: readonly IArmTrack[],
  rigs: Rigs,
  bind: typeof prepareLimbFit = prepareLimbFit,
): IAutoMovieResult<IGoalTrack[], IAutoMovieCompilerFinding, null> {
  const goals: IGoalTrack[] = [];
  for (const track of tracks) {
    const { performer, side, action, start, end } = track;
    const site = (track.site ?? "grip") + (side === "left" ? "Left" : "Right");
    const rig = rigs.get(performer);
    const grip = rig?.sites.get(site);
    if (!grip || grip.bone !== side + "Hand") return motionFailure("motion.grip", "reference", site,
      "a grip measured in the holding hand", "The requested grip has no wrist-local frame.");
    const parent = Rigid.prepareParent(grip.frame);
    const elbow = Index[side === "left" ? "leftLowerArm" : "rightLowerArm"];
    const goal: IGoalTrack = {
      pickup: track.pickup && rig ? preparePickup(track, rig, grip.frame, bind) : undefined,
      freeArm: track.freeArm,
      base: track.base,
      resolveFollow: track.resolveFollow,
      follows: track.follows && `${track.follows}Arm`,
      performer, action, start, end, transport: track.transport, limb: side === "left" ? "leftArm" : "rightArm",
      at(instant, owner) {
        const frame = track.at(instant, owner);
        if (!frame && track.station !== undefined) return motionFailure("motion.grip", "reference", track.station,
          "a live handle throughout the grip", "The carrying station disappeared.");
        if (!frame) return { success: true, value: null };
        const wrist = parent(frame);
        const middle = owner.bones?.[elbow];
        if (!middle) return motionFailure("motion.grip", "reference", site,
          "a posed elbow", "The grip has no measured bend plane.");
        const clavicle = track.collar?.(instant);
        let fitted: { pose: NonNullable<typeof owner.motion>["pose"]; bones: NonNullable<typeof owner.bones> } | undefined;
        let poleOwner = owner;
        if (
          clavicle && (clavicle.flexion !== 0 || clavicle.abduction !== 0) && rig?.skeleton && rig.resolve
        ) {
          const collarBone = `${side}Shoulder` as const;
          const basePose = owner.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
          const adjusted = {
            ...basePose,
            joints: [
              ...basePose.joints.filter((j) => j.bone !== collarBone),
              { bone: collarBone, flexion: clavicle.flexion, abduction: clavicle.abduction, twist: 0 },
            ],
          };
          const resolvedBones = rig.resolve(adjusted);
          fitted = { pose: adjusted, bones: resolvedBones };
          poleOwner = { ...owner, bones: resolvedBones, motion: { pose: adjusted, expression: owner.motion?.expression ?? null } };
        }
        const activeMiddle = poleOwner.bones?.[elbow] ?? middle;
        return { success: true, value: {
          point: wrist.position, rotation: wrist.rotation,
          bend: track.bend?.(instant, poleOwner, frame) ?? Rigid.preparePoint(owner.root)(activeMiddle.worldPosition),
          reach: "exact", contact: grip.frame.position,
          ...(fitted ? { fitted } : {}),
        } };
      },
    };
    const { carry } = track;
    if (
      carry &&
      rig?.resolve &&
      start <= carry.start &&
      carry.end <= end &&
      carry.start < carry.end
    ) {
      let carryBow: { readonly abduction?: number; readonly flexion?: number } | undefined;
      const geometry = rig.geometry ?? rig.segments ?? rig.profile;
      if (geometry && geometry.segments.length > 0 && rig.skeleton) {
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
        const upperBone: Bone = `${side}UpperArm`;
        const upperConstraint = rig.skeleton.bones.find((b) => b.bone === upperBone)?.constraint ??
          DefaultRom[upperBone];
        const upperScan = upperConstraint
          ? Rom.prepareScanJointRom(upperBone, upperConstraint)
          : null;
        const origin: Frame = {
          position: { x: 0, y: 0, z: 0 },
          rotation: Q.identity(),
        };
        const isClear = (abduction: number, flexion: number): boolean => {
          const candidate = abduction !== 0 || flexion !== 0
            ? { abduction, flexion }
            : undefined;
          const path = prepareArmPath(
            side,
            rig,
            carry.start,
            carry.end,
            carry.opening,
            carry.closure,
            grip.frame.position,
            false,
            !!carry.collar,
            false,
            undefined,
            candidate,
          );
          for (let k = 1; k < 16; ++k) {
            const t = carry.start + (carry.end - carry.start) * (k / 16);
            const sample = path(t, carry.opening, origin);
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
            if ((selfPairs(frames, frames)?.depth ??
              0) > selfLimit)
              return false;
          }
          return true;
        };
        if (!isClear(0, 0)) {
          const probes: { readonly abduction: number; readonly flexion: number; readonly norm: number }[] = [];
          for (const a of [0, 5, 10, 20, 35, 50, 65, -5, -10, -20]) {
            for (const f of [0, 5, -5, 15, -15, 30, -30, 45, -45]) {
              if (a === 0 && f === 0) continue;
              probes.push({ abduction: a, flexion: f, norm: Math.hypot(a, f) });
            }
          }
          probes.sort((x, y) => x.norm - y.norm);
          let found: { readonly abduction: number; readonly flexion: number } | undefined;
          for (const probe of probes) {
            if (isClear(probe.abduction, probe.flexion)) {
              found =
              probe;
              break;
            }
          }
          if (found !== undefined) {
            let lo = 0;
            let hi = 1;
            let best = found;
            for (let iter = 0; iter < 8; ++iter) {
              const mid = (lo + hi) / 2;
              const a = found.abduction * mid;
              const f = found.flexion * mid;
              if (isClear(a, f)) {
                best =
                { abduction: a, flexion: f };
                hi =
                mid;
              } else lo = mid;
            }
            carryBow = best;
          }
        }
      }
      if (start < carry.start) goals.push({ ...goal, end: carry.start });
      goals.push({
        ...goal,
        start: carry.start,
        end: carry.end,
        keepPickupEnd: true,
        pickup: prepareArmPath(
          side,
          rig,
          carry.start,
          carry.end,
          carry.opening,
          carry.closure,
          grip.frame.position,
          false,
          !!carry.collar,
          false,
          undefined,
          carryBow,
        ),
      });
      if (carry.end < end) {
        const carryBones = rig.resolve(carry.closure);
        const carryElbow = carryBones[elbow]?.worldPosition;
        goals.push(
          carryElbow
            ? {
                ...goal,
                start: carry.end,
                at(instant, owner) {
                  const res = goal.at(instant, owner);
                  if (!res.success || !res.value) return res;
                  return {
                    success: true,
                    value: {
                      ...res.value,
                      bend: Rigid.preparePoint(owner.root)(carryElbow),
                    },
                  };
                },
              }
            : { ...goal, start: carry.end },
        );
      }
    } else goals.push(goal);
  }
  return { success: true, value: goals };
}

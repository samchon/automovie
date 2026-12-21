import type { AutoMovieHumanLimb, IAutoMovieCompilerFinding, IAutoMovieResult } from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { Rigs } from "../performance/retainedRigs";
import { prepareLimbFit } from "./prepareLimbFit";
import type { ApplyGoals } from "./ApplyGoals";
import { prepareFreeReach } from "./prepareFreeReach";

export function prepareGoalFits(
  goals: readonly IGoalTrack[],
  rigs: Rigs,
  terminal: number,
  bind: typeof prepareLimbFit = prepareLimbFit,
): IAutoMovieResult<ReadonlyMap<string, ApplyGoals>, IAutoMovieCompilerFinding, null> {
  const groups = new Map<string, IGoalTrack[]>();
  for (const goal of goals) {
    const list = groups.get(goal.performer) ?? [];
    list.push(goal);
    groups.set(goal.performer, list);
  }
  const result = new Map<string, ApplyGoals>();
  for (const [id, tracks] of groups) {
    const rig = rigs.get(id);
    const skeleton = rig?.skeleton;
    if (!rig || !skeleton) return motionFailure("motion.fit", "reference", id,
      "a skeletal performer", "A moving goal requires an articulated rig.");
    const fits = new Map<AutoMovieHumanLimb, NonNullable<ReturnType<typeof prepareLimbFit>>>();
    const indices = new Map<AutoMovieHumanLimb, number[]>();
    tracks.sort((a, b) => a.start - b.start || a.end - b.end);
    for (const [index, track] of tracks.entries()) {
      const { limb, start, end } = track;
      if (Math.abs(start) < Infinity && Math.abs(end) < Infinity && start <= end) {
        // Ordered finite goal interval.
      } else return motionFailure("motion.fit", "timing", limb, "an ordered finite goal interval",
        "The moving goal has invalid boundaries.", [id, track.action, limb]);
      const list = indices.get(limb);
      const before = list && tracks[list[list.length - 1]!];
      if (before && (before.end > start || before.start === start && start === end))
        return motionFailure("motion.fit", "conflict", limb, "one active target per limb",
          "Two moving goals occupy the same limb.", [id, track.action, limb]);
      if (list) {
        list.push(index);
        continue;
      }
      indices.set(limb, [index]);
      const fit = bind(rig, limb);
      if (!fit) return motionFailure("motion.fit", "reference", limb,
        "a complete articulated chain", "The goal has no upper, lower and terminal chain.");
      fits.set(limb, fit);
    }
    const previous = new Map<AutoMovieHumanLimb, IGoalTrack>();
    const paths = tracks.some((track) => track.freeArm || track.resolveFollow)
      ? new Array<ReturnType<typeof prepareFreeReach> | undefined>(tracks.length) : undefined;
    if (paths) {
      for (const follow of [false, true]) for (const [index, track] of tracks.entries()) {
        if (Boolean(track.follows) !== follow) continue;
        const prior = track.freeArm?.guard && previous.get(track.limb);
        previous.set(track.limb, track);
        const guard = prior && prior.end === track.start && prior.freeArm?.release === prior.end ? prior : undefined;
        if (!track.freeArm && !track.resolveFollow) continue;
        let boundTrack = track;
        if (track.follows) {
          const leadLimb = track.follows;
          const leadList = indices.get(leadLimb);
          const leadFit = fits.get(leadLimb);
          const rawBase = track.freeArm?.base;
          if (leadList && leadFit && rawBase) {
            const leadAt = (instant: Parameters<NonNullable<IGoalTrack["freeArm"]>["base"]>[0]) => {
              const owner = rawBase(instant);
              if (!owner?.bones) return owner;
              const { filmSecond } = instant;
              const left = instant.side === "left" || (instant.side === undefined && filmSecond === terminal);
              let subject = owner;
              for (const idx of leadList) {
                const lead = tracks[idx]!;
                if (lead.start > filmSecond) break;
                if (lead.start === lead.end || (left ? lead.start < filmSecond : filmSecond < lead.end)) {
                  const pose = subject.motion?.pose ?? { skeleton: skeleton.id, root: null, joints: [] };
                  const leadPath = lead.pickup ?? paths[idx]?.(filmSecond);
                  const free = leadPath && (filmSecond < lead.end || !lead.pickup)
                    ? leadPath(filmSecond, pose, subject.root) : undefined;
                  const target: ReturnType<IGoalTrack["at"]> = free ? { success: true as const, value: free.goal } : lead.at(instant, subject);
                  if (!target.success || !target.value || !subject.bones) break;
                  const solved = free ?? target.value.fitted;
                  const fitted = leadFit(subject.root, solved?.pose ?? pose, solved?.bones ?? subject.bones,
                    target.value, lead.action);
                  if (fitted.success && fitted.value)
                    subject = { ...subject, bones: fitted.value.bones,
                      motion: { pose: fitted.value.pose, expression: subject.motion?.expression ?? null } };
                  break;
                }
              }
              return subject;
            };
            track.resolveFollow?.(leadAt);
            if (track.freeArm) boundTrack = { ...track, freeArm: { ...track.freeArm, base: leadAt } };
          }
        }
        if (boundTrack.freeArm)
          paths[index] = prepareFreeReach(boundTrack, rig, fits.get(track.limb)!, guard);
      }
    }
    const checkFits = tracks.some((track) => track.checkFit);
    const apply: ApplyGoals = (instant, owner) => {
      const { filmSecond } = instant;
      const left = instant.side === "left" || (instant.side === undefined && filmSecond === terminal);
      let subject = owner;
      const errors: IAutoMovieCompilerFinding[] = [];
      // An admitted limb has monotone ends. Search by end so an instant
      // between adjacent windows remains visible on both sides. Keep the
      // original cross-limb order for sequential fits and their findings.
      const active: number[] = [];
      for (const list of indices.values()) {
        let low = 0, high = list.length;
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          if (tracks[list[mid]!]!.end < filmSecond) low = mid + 1;
          else high = mid;
        }
        for (let i = low; i < list.length; ++i) {
          const index = list[i]!;
          const { start, end } = tracks[index]!;
          if (start > filmSecond) break;
          if (start === end || (left ? start < filmSecond : filmSecond < end)) active.push(index);
        }
      }
      if (indices.size > 1 && active.length > 1) active.sort((a, b) =>
        Number(!!tracks[a]!.follows) - Number(!!tracks[b]!.follows) || a - b);
      for (const index of active) {
        const track = tracks[index]!;
        const { limb, action } = track;
        const pose = subject.motion?.pose ?? { skeleton: skeleton.id, root: null, joints: [] };
        const conflict = subject.limbs.some((row) => row.limb === limb);
        const path = track.pickup ?? paths?.[index]?.(filmSecond);
        // A free return owns its left limit at closure. A pickup instead
        // hands its end to the incoming grip, which may carry new limits.
        const free = path && (filmSecond < track.end || !track.pickup) && subject.bones && !conflict
          ? path(filmSecond, pose, subject.root) : undefined;
        const target: ReturnType<IGoalTrack["at"]> = free ? { success: true as const, value: free.goal } :
          track.at(instant, track.follows || track.bearing ? subject : owner);
        if (!target.success) {
          errors.push(...target.errors);
          continue;
        }
        if (!target.value) continue;
        if (!subject.bones || conflict) {
          errors.push(...motionFailure("motion.fit", "conflict", limb, "one available limb",
            "A moving goal conflicts with the base pose.", [id, action, limb]).errors);
          continue;
        }
        const solved = free ?? (target.value.fitted && subject !== owner ? (() => {
          const merged = new Map(pose.joints.map((j) => [j.bone, j]));
          const orig = new Map((owner.motion?.pose.joints ?? []).map((j) => [j.bone, j]));
          for (const j of target.value.fitted.pose.joints) {
            const prev = orig.get(j.bone);
            if (!prev || prev.flexion !== j.flexion || prev.abduction !== j.abduction || prev.twist !== j.twist)
              merged.set(j.bone, j);
          }
          const nextPose = { ...pose, joints: [...merged.values()] };
          return { pose: nextPose, bones: rig.resolve!(nextPose) };
        })() : target.value.fitted);
        const fitted = fits.get(limb)!(subject.root, solved?.pose ?? pose, solved?.bones ?? subject.bones, target.value, action,
          left && track.regularAt === filmSecond);
        if (!fitted.success) errors.push(...fitted.errors);
        if (!fitted.value) continue;
        subject = { ...subject, bones: fitted.value.bones,
          limbs: [...subject.limbs, fitted.value.observation],
          motion: { pose: fitted.value.pose, expression: subject.motion?.expression ?? null } };
      }
      if (checkFits) for (const index of active) {
        const findings = tracks[index]!.checkFit?.(instant, subject);
        if (findings) errors.push(...findings);
      }
      return errors.length ? { success: false, value: subject,
        errors: errors.map((error) => ({ ...error, location: { subject: id, filmTime: filmSecond } })) }
        : { success: true, value: subject };
    };
    const spans = paths?.every((path, i) => path?.spans && !tracks[i]!.pickup)
      ? paths.flatMap((path) => path!.spans!) : undefined;
    result.set(id, spans ? Object.assign(apply, { spans, windows: tracks.map(({ start, end }) => ({ start, end })) }) : apply);
  }
  return { success: true, value: result };
}

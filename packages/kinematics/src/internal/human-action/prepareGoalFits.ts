import type {
  AutoMovieHumanLimb,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { Rigs } from "../performance/retainedRigs";
import { prepareLimbFit } from "./prepareLimbFit";

export type ApplyGoals = (instant: Reader.IInstant, owner: Reader.ISubject) =>
  IAutoMovieResult<Reader.ISubject, IAutoMovieCompilerFinding, Reader.ISubject>;

export function prepareGoalFits(
  goals: readonly IGoalTrack[],
  rigs: Rigs,
  terminal: number,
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
    const previous = new Map<AutoMovieHumanLimb, IGoalTrack>();
    tracks.sort((a, b) => a.start - b.start || a.end - b.end);
    for (const track of tracks) {
      const { limb, start, end } = track;
      const before = previous.get(limb);
      if (before && (before.end > start || before.start === start && start === end))
        return motionFailure("motion.fit", "conflict", limb, "one active target per limb",
          "Two moving goals occupy the same limb.", [id, track.action, limb]);
      previous.set(limb, track);
      if (fits.has(limb)) continue;
      const fit = prepareLimbFit(rig, limb);
      if (!fit) return motionFailure("motion.fit", "reference", limb,
        "a complete articulated chain", "The goal has no upper, lower and terminal chain.");
      fits.set(limb, fit);
    }
    result.set(id, (instant, owner) => {
      const { filmSecond } = instant;
      const left = instant.side === "left" || (instant.side === undefined && filmSecond === terminal);
      let subject = owner;
      const errors: IAutoMovieCompilerFinding[] = [];
      for (const track of tracks) {
        const { start, end, limb, action } = track;
        if (start > filmSecond) break;
        if (start !== end ? left ? start === filmSecond || end < filmSecond : end <= filmSecond : start !== filmSecond)
          continue;
        const target = track.at(instant, owner);
        if (!target.success) {
          errors.push(...target.errors);
          continue;
        }
        if (!target.value) continue;
        if (!subject.bones || subject.limbs.some((row) => row.limb === limb)) {
          errors.push(...motionFailure("motion.fit", "conflict", limb, "one available limb",
            "A moving goal conflicts with the base pose.", [id, action, limb]).errors);
          continue;
        }
        const pose = subject.motion?.pose ?? { skeleton: skeleton.id, root: null, joints: [] };
        const fitted = fits.get(limb)!(subject.root, pose, subject.bones, target.value, action,
          left && track.regularAt === filmSecond);
        if (!fitted.success) errors.push(...fitted.errors);
        if (!fitted.value) continue;
        subject = { ...subject, bones: fitted.value.bones,
          limbs: [...subject.limbs, fitted.value.observation],
          motion: { pose: fitted.value.pose, expression: subject.motion?.expression ?? null } };
      }
      return errors.length ? { success: false, value: subject,
        errors: errors.map((error) => ({ ...error, location: { subject: id, filmTime: filmSecond } })) }
        : { success: true, value: subject };
    });
  }
  return { success: true, value: result };
}

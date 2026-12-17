import { AutoMovieCoreBoneNames } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditSpin,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import { HUMAN_AUDIT_BONE_SPIN_LEVELS } from "./HUMAN_AUDIT_BONE_SPIN_LEVELS";
import { HUMAN_AUDIT_BONE_SPIN_RICHARDSON } from "./HUMAN_AUDIT_BONE_SPIN_RICHARDSON";
import { HUMAN_AUDIT_TURN_SNAP } from "./HUMAN_AUDIT_TURN_SNAP";
import { prepareHumanAuditBoneSpinBetween } from "./prepareHumanAuditBoneSpinBetween";

/** Keep the worst bone turn after resolving smooth motion by halving. */
export function measureHumanAuditBoneSpin(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  rate: number = 24,
  limit: number = HUMAN_AUDIT_TURN_SNAP,
): IAutoMovieMotionHumanAuditSpin.IResult {
  const times: number[] = readHumanAuditSampleTimes(0, motion.end, rate);
  const bonesAt: (t: number) => IAutoMovieResolvedBones = motion.bones(subject);
  const frames: IAutoMovieResolvedBones[] = times.map(
    (t: number): IAutoMovieResolvedBones => bonesAt(t),
  );
  const result: IAutoMovieMotionHumanAuditSpin.IResult = {
    turn: { value: 0, time: 0, where: "none" },
    spin: { value: 0, time: 0, where: "none" },
  };
  const between: readonly ((
    a: IAutoMovieResolvedBones,
    b: IAutoMovieResolvedBones,
  ) => number)[] =
    AutoMovieCoreBoneNames.map(prepareHumanAuditBoneSpinBetween);
  for (let i: number = 0; i + 1 < times.length; i++) {
    for (let b: number = 0; b < frames[i]!.length; ++b) {
      if (frames[i]![b] === undefined) continue;
      const bone: AutoMovieHumanoidBone = AutoMovieCoreBoneNames[b]!;
      const turned: (
        a: IAutoMovieResolvedBones,
        b: IAutoMovieResolvedBones,
      ) => number = between[b]!;
      const turn: number = turned(frames[i]!, frames[i + 1]!);
      const spin: number = turn / (times[i + 1]! - times[i]!);
      if (spin > result.spin.value)
        result.spin = { value: spin, time: times[i]!, where: bone };
      const around: number[] = [];
      if (i > 0) around.push(turned(frames[i - 1]!, frames[i]!));
      if (i + 2 < times.length)
        around.push(turned(frames[i + 1]!, frames[i + 2]!));
      const usual: number =
        around.length === 0
          ? 0
          : around.reduce((sum: number, v: number): number => sum + v, 0) /
            around.length;
      if (turn - usual <= limit) continue;
      let start: number = times[i]!;
      let end: number = times[i + 1]!;
      let first: IAutoMovieResolvedBones = frames[i]!;
      let last: IAutoMovieResolvedBones = frames[i + 1]!;

      // The larger half's excess over half the interval's turn: a smooth
      // turn's is its angular acceleration's, which falls fourfold a
      // halving, while a snap of `s` keeps about half of `s` in the half
      // that holds it. A bisection whose excess is below half the limit and
      // has fallen at least twofold since the level above (the geometric
      // mean of a smooth turn's 4 and a snap's 1) follows a smooth turn,
      // and stops: the Richardson test.
      let whole: number = turn;
      let excess: number | undefined;
      let smooth: boolean = false;
      for (let level: number = 0; level < HUMAN_AUDIT_BONE_SPIN_LEVELS; level++) {
        const middle: number = (start + end) / 2;
        const halfway: IAutoMovieResolvedBones = bonesAt(middle);
        const early: number = turned(first, halfway);
        const late: number = turned(halfway, last);
        const larger: number = Math.max(early, late);
        if (early >= late) {
          end = middle;
          last = halfway;
        } else {
          start = middle;
          first = halfway;
        }
        const surplus: number = larger - whole / 2;
        if (
          excess !== undefined &&
          surplus < limit / 2 &&
          surplus <= excess / HUMAN_AUDIT_BONE_SPIN_RICHARDSON
        ) {
          smooth = true;
          break;
        }
        excess = surplus;
        whole = larger;
      }
      if (smooth) continue;
      const left: number = turned(first, last);
      if (left > limit && left > result.turn.value)
        result.turn = { value: left, time: start, where: bone };
    }
  }
  return result;
}

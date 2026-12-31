import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipAngles } from "./IClipAngles";
import type { IClipBranch } from "./IClipBranch";
import type { IClipBranchRequest } from "./IClipBranchRequest";
import { createLivePrefix } from "./createLivePrefix";
import { dropWoundBranches } from "./dropWoundBranches";
import { isPreferred } from "./isPreferred";
import { listFullTurns } from "./listFullTurns";

/**
 * Choose among the solutions of a joint for a whole recording at once.
 *
 * Three axes have two solutions, and each angle is known up to full turns. One pass
 * forward keeps for each of them the best way that leads there, so the result is the
 * best of all sequences. Three sums are compared, the next only where those before are
 * equal: coordinates that step by more than 90 degrees, degrees outside the ranges, and
 * the whole change, counted from the compared pose. Where the outer axes are square to
 * the middle one, both solutions differ by 180 degrees in the outer angles, so 90 parts
 * staying from changing over. Of equal sequences the one with the earlier solution counts,
 * then the one with the lower angle, from the last second back.
 *
 * Two kinds of branches are left out early, and both only until a later second speaks for
 * them. While the branches with the fewest jumps go on without another one, those with more
 * cannot win. Where they all jump, the seconds since then are gone through again from the
 * solutions that are known, and later ones are tried anew. A branch that is some full turns
 * away from a better one is left out by {@link dropWoundBranches}. An open coordinate keeps
 * the angle before, so there every branch counts and the pass goes back for them. No second is
 * gone through more than three times for that.
 *
 * @yields Degrees in order, as soon as all branches that can still win have them in common.
 */
export function* chooseAngleBranches(
  { count, start, ranges, winds, solve }: IClipBranchRequest,
): Generator<readonly number[]> {
  if (count === 0) return;
  let states: readonly IClipBranch[] = [{
    solution: 0, angles: [...start], base: start, turns: start.map(() => 0),
    jumps: 0, outside: 0, change: 0, before: null, heirs: 0,
  }];
  // Each level stores the score and key of one partial assignment.
  // The cursor and its working rows are private to this recording.
  const levels: ILevel[] = ranges.map(({ least, most }, axis) => ({
    least, most,
    winding: !winds[axis] ? "none" : least === -Infinity || most === Infinity ? "nearest" : "listed",
    choices: undefined, index: 0, suffix: "", moved: undefined, key: "",
    jumps: 0, outside: 0, change: 0,
  }));
  const values: number[] = [];
  const turns: number[] = [];
  const isLimited: boolean = levels.some(({ least, most, winding }) =>
    winding === "nearest" && (least > -Infinity || most < Infinity));
  /** Each solution has one copy, whatever comes before it. */
  const isSingle: boolean = levels.every(({ least, most, winding }) =>
    winding === "none" || (winding === "listed" && most - least < 360));
  const live = createLivePrefix<IClipBranch>();
  /** Closed solutions behind the first point to which the pass can go back. */
  let known: (readonly IClipAngles[] | undefined)[] = [];
  /** Where branches with more jumps were left out. */
  let trial: ITrial | undefined;
  /** Where the first branch was left out for its full turns. It comes no later than the trial. */
  let cut: ICheckpoint | undefined;
  /** The second from which on a trial may begin, and the one before which every branch counts. */
  let [resumes, whole]: [number, number] = [0, 0];
  for (let second: number = 0; second < count; ++second) {
    const next = new Map<string, IClipBranch>();
    let shared: readonly IClipAngles[] | undefined = known[second];
    let isOpen: boolean = false;
    for (const before of states) {
      const solutions: readonly IClipAngles[] = shared ?? solve(second, before.angles);
      // A closed solve is independent of the preceding angles. Its winding
      // windows still depend on them, even when its base angles are shared.
      if (!shared && solutions.every(({ open }) => !open.some((one) => one))) shared = solutions;
      if (!shared && (trial || cut)) {
        isOpen = true;
        break;
      }
      for (let i = 0; i < solutions.length; ++i) {
        const { angles, open } = solutions[i]!;
        for (let j = 0; j < levels.length; ++j)
          prepareLevel(levels[j]!, j, angles[j]!, !shared && open[j]!, before, count - second);
        enumerate(next, before, i, angles, second === 0);
      }
    }
    if (isOpen) {
      whole = second;
      resumes = second;
      ({ at: second, states } = cut ?? trial!);
      cut = undefined;
      trial = undefined;
      continue;
    }
    if (trial || cut) known[second] = shared;
    states = [...next.values()];
    const last: boolean = second + 1 === count;
    if (trial) {
      const { jumps } = trial;
      states = states.filter((one) => one.jumps === jumps);
      // Jumps never decrease, so another way may win only if all of these jump.
      if (states.length === 0) {
        if (cut === trial) cut = undefined;
        resumes = second;
        ({ at: second, states } = trial);
        trial = undefined;
        continue;
      }
    } else if (!cut) live.append(states);
    if (isLimited && shared && second >= whole && !last) {
      const left: readonly IClipBranch[] = dropWoundBranches(states, levels, count - second);
      if (left !== states) {
        cut ??= trial ?? { at: second, states };
        states = left;
      }
    }

    if (last) {
      const winner: IClipBranch = states.reduce((best, one) => isPreferred(one, best) ? one : best);
      const from: ICheckpoint | undefined = cut ?? trial;
      if (from) live.adopt([winner], second - from.at);
      else live.keep(winner);
      cut = undefined;
      trial = undefined;
    } else if (trial) {
      // Where the branches without another jump reach every solution, the others end here.
      if (!isSingle || states.length < shared!.length) continue;
      live.adopt(states, second - trial.at);
      trial = undefined;
    }
    if (!cut) {
      for (const { angles } of live.release()) yield angles;
      if (second >= resumes) known = [];
    }
    if (last || !shared || second < resumes || states.length < 2) continue;
    const jumps: number = states.reduce((low, one) => Math.min(low, one.jumps), Infinity);
    if (states.some((one) => one.jumps > jumps)) {
      trial = { at: second, states, jumps };
      states = states.filter((one) => one.jumps === jumps);
    }
  }

  /** Find the copies of one angle that count behind a branch. */
  function prepareLevel(
    level: ILevel, axis: number, angle: number, isFree: boolean, before: IClipBranch, remaining: number,
  ): void {
    level.index = 0;
    level.choices = undefined;
    level.moved = undefined;
    level.suffix = "";
    turns[axis] = 0;
    values[axis] = angle;
    if (isFree) level.suffix = String(angle);
    else if (level.winding === "listed")
      level.choices = listFullTurns(angle, level, before.angles[axis]!, remaining);
    else if (level.winding === "nearest") {
      // Turns are whole numbers beside the angles, so branches that are full turns apart
      // take the same steps to the last bit.
      const { least, most } = level;
      const [base, turned] = [before.base[axis]!, before.turns[axis]!];
      let turn: number = turned + Math.round((base - angle) / 360);
      if (least > -Infinity) turn = Math.max(turn, Math.ceil((least - angle) / 360));
      if (most < Infinity) turn = Math.min(turn, Math.floor((most - angle) / 360));
      turns[axis] = turn;
      values[axis] = angle + 360 * turn;
      level.moved = Math.abs(angle - base + 360 * (turn - turned));
      // Without a limit nothing ever tells the copies apart.
      if (least > -Infinity || most < Infinity) level.suffix = String(turn);
    }
  }

  /** Visit the Cartesian product in declaration order, last axis changing first. */
  function enumerate(
    next: Map<string, IClipBranch>, before: IClipBranch, solution: number,
    base: readonly number[], first: boolean,
  ): void {
    let axis = 0;
    for (;;) {
      // A carry invalidates only this suffix. Each score adds the terms
      // in axis order, starting with the predecessor totals.
      for (; axis < levels.length; ++axis) {
        const level = levels[axis]!;
        const prefix = axis ? levels[axis - 1] : undefined;
        const prior = prefix ?? before;
        const turn = level.choices?.[level.index];
        if (turn) values[axis] = turn.angle;
        const angle = values[axis]!;
        const moved = level.moved ?? Math.abs(angle - before.angles[axis]!);
        const excess = Math.max(angle - level.most, level.least - angle);
        level.key = `${prefix?.key ?? solution}|${turn?.key ?? level.suffix}`;
        level.jumps = prior.jumps + Number(!first && moved > 90);
        level.outside = excess > CLIP_DEGENERATE ? prior.outside + excess : prior.outside;
        level.change = prior.change + moved;
      }
      const end = axis ? levels[axis - 1] : undefined;
      const key = end?.key ?? String(solution);
      const { jumps, outside, change }: IClipBranch.IScore = end ?? before;
      const present = next.get(key);
      if (!present) {
        next.set(key, {
          solution, angles: values.slice(), base, turns: turns.slice(), before,
          jumps, outside, change, heirs: 0,
        });
      } else if (isPreferred.isBetter({ jumps, outside, change }, present) ||
          (!isPreferred.isBetter(present, { jumps, outside, change }) &&
          isPreferred.precedes(before, present.before!))) {
        Object.assign(present, { base, before, jumps, outside, change });
        for (let i = 0; i < values.length; ++i) {
          present.angles[i] = values[i]!;
          present.turns[i] = turns[i]!;
        }
      }
      while (--axis >= 0) {
        const level = levels[axis]!;
        if (level.choices && ++level.index < level.choices.length) break;
        level.index = 0;
      }
      if (axis < 0) return;
    }
  }
}

/** A second to which the pass can go back, with all of its branches. */
interface ICheckpoint {
  readonly at: number;
  readonly states: readonly IClipBranch[];
}

/** The branches with the fewest jumps go on alone from here. */
interface ITrial extends ICheckpoint {
  readonly jumps: number;
}

/** The winding choices and current prefix at one joint coordinate. */
interface ILevel extends IClipBranch.IAxis, IClipBranch.IScore {
  choices: ReturnType<typeof listFullTurns> | undefined;
  index: number;
  suffix: string;

  /** Degrees of the step where full turns are counted apart. */
  moved: number | undefined;
  key: string;
}

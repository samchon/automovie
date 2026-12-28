import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipAngles } from "./IClipAngles";
import type { IClipBranchRequest } from "./IClipBranchRequest";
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
 * staying from changing over.
 *
 * @yields Degrees in order, as soon as a single survivor fixes the prefix.
 */
export function* chooseAngleBranches(
  { count, start, ranges, winds, solve }: IClipBranchRequest,
): Generator<readonly number[]> {
  if (count === 0) return;
  let states: readonly IState[] = [
    { angles: start, jumps: 0, outside: 0, change: 0, before: null },
  ];
  // Each level stores the score and key of one partial assignment.
  // The cursor and its working row are private to this recording.
  const levels: ILevel[] = ranges.map(({ least, most }, axis) => ({
    least, most, wind: winds[axis]!, choices: undefined, index: 0, suffix: "", key: "",
    jumps: 0, outside: 0, change: 0,
  }));
  const values: number[] = [];
  const limited = levels.some(({ wind, least, most }) =>
    wind && (least === -Infinity) !== (most === Infinity));
  let trial: ITrial | undefined;
  let replay: ITrial | undefined;
  for (let second: number = 0; second < count; ++second) {
    const next = new Map<string, IChoice>();
    let shared: readonly IClipAngles[] | undefined = replay?.solved[second - replay.at - 1];
    for (const before of states) {
      const solutions: readonly IClipAngles[] = shared ?? solve(second, before.angles);
      // A closed solve is independent of the preceding angles. Its winding
      // windows still depend on them, even when its base angles are shared.
      if (!shared && solutions.every(({ open }) => !open.some((one) => one))) shared = solutions;
      if (trial && !shared) {
        trial.retry = true;
        break;
      }
      for (let i = 0; i < solutions.length; ++i) {
        const { angles, open } = solutions[i]!;
        for (let j = 0; j < levels.length; ++j) {
          const level = levels[j]!;
          const angle = angles[j]!;
          const free = !shared && open[j];
          level.index = 0;
          if (level.wind && !free) {
            level.choices = listFullTurns(angle, level, before.angles[j]!, count - second);
          } else {
            level.choices = undefined;
            level.suffix = free ? String(angle) : "";
            values[j] = angle;
          }
        }
        enumerate(next, before, levels, values, String(i), second === 0, trial);
      }
    }
    states = [...next.values()];
    const last = second + 1 === count;
    // A one-sided limit can leave an extra winding at every frame. If
    // the cheapest prefixes finish without another jump, no discarded
    // prefix can catch them, even at a distant limit. Save the first
    // split so we can restore the original order if this proof fails.
    if (limited && !trial && !replay && !last && shared && states.length > shared.length) {
      const jumps = states.reduce((low, one) => Math.min(low, one.jumps), Infinity);
      if (states.some((one) => one.jumps > jumps))
        trial = { at: second, states, jumps, solved: [], retry: false };
    }
    if (trial) {
      if (shared && second > trial.at) trial.solved.push(shared);
      const floor = trial.jumps;
      states = states.filter((one) => one.jumps === floor);
      if (!trial.retry && states.length && !last) continue;
      // A removed predecessor may have inserted a key earlier. Resolve
      // ties, open coordinates and unavoidable jumps in the full order.
      if (trial.retry || !states.length || tied(states)) {
        states = trial.states;
        second = trial.at;
        replay = trial;
        trial = undefined;
        continue;
      }
    }
    if (states.length !== 1 && !last) continue;
    const winner: IState = states.length === 1 ? states[0]! :
      states.reduce((best, one) => isBetter(one, best) ? one : best);
    // No alternative can depend on these back pointers now. Reverse only
    // the decided suffix, retaining the last angles and cumulative score.
    let row: IState | null = winner;
    let first: IState | null = null;
    while (row?.before) {
      const prior: IState = row.before;
      row.before = first;
      first = row;
      row = prior;
    }
    while (first) {
      yield first.angles;
      first = first.before;
    }
  }
}

/** One ordered checkpoint and the closed solutions reusable on replay. */
interface ITrial {
  readonly at: number;
  readonly states: readonly IState[];
  readonly jumps: number;
  readonly solved: (readonly IClipAngles[])[];
  retry: boolean;
}

function tied(states: readonly IState[]): boolean {
  const best = states.reduce((a, b) => isBetter(b, a) ? b : a);
  return states.some((one) => one !== best && !isBetter(best, one));
}

/** The priorities, in decreasing order. */
interface IScore {
  jumps: number;
  outside: number;
  change: number;
}

/** A retained solution, or the initial pose. */
interface IState extends IScore {
  readonly angles: readonly number[];
  before: IState | null;
}

/** Only a choice in the next, unpublished frame may be improved in place. */
interface IChoice extends IState {
  readonly angles: number[];
}

/** The winding choices and current prefix at one joint coordinate. */
interface ILevel extends IScore {
  readonly least: number;
  readonly most: number;
  readonly wind: boolean;
  choices: ReturnType<typeof listFullTurns> | undefined;
  index: number;
  suffix: string;
  key: string;
}

/** Visit the Cartesian product in declaration order, last axis changing first. */
function enumerate(
  next: Map<string, IChoice>, before: IState, levels: readonly ILevel[],
  values: number[], solution: string, first: boolean, trial: ITrial | undefined,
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
      const moved = Math.abs(angle - before.angles[axis]!);
      const excess = Math.max(angle - level.most, level.least - angle);
      level.key = `${prefix?.key ?? solution}|${turn?.key ?? level.suffix}`;
      level.jumps = prior.jumps + Number(!first && moved > 90);
      level.outside = excess > CLIP_DEGENERATE ? prior.outside + excess : prior.outside;
      level.change = prior.change + moved;
    }
    const end = axis ? levels[axis - 1] : undefined;
    const key = end?.key ?? solution;
    const score = end ?? before;
    const known = next.get(key);
    if (trial && known && known.jumps === trial.jumps && score.jumps === trial.jumps &&
      !isBetter(score, known) && !isBetter(known, score)) trial.retry = true;
    if (!known) {
      next.set(key, {
        angles: values.slice(), before,
        jumps: score.jumps, outside: score.outside, change: score.change,
      });
    } else if (isBetter(score, known)) {
      known.before = before;
      known.jumps = score.jumps;
      known.outside = score.outside;
      known.change = score.change;
      for (let i = 0; i < values.length; ++i) known.angles[i] = values[i]!;
    }
    while (--axis >= 0) {
      const level = levels[axis]!;
      if (level.choices && ++level.index < level.choices.length) break;
      level.index = 0;
    }
    if (axis < 0) return;
  }
}

function isBetter(one: IScore, other: IScore): boolean {
  if (one.jumps !== other.jumps) return one.jumps < other.jumps;
  if (one.outside !== other.outside) return one.outside < other.outside;
  return one.change < other.change;
}

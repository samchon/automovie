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
  let states: readonly IState[] = [
    { angles: start, jumps: 0, outside: 0, change: 0, before: null },
  ];
  for (let second: number = 0; second < count; ++second) {
    const next: Map<string, IState> = new Map();
    let shared: readonly IClipAngles[] | null = null;
    for (const before of states) {
      const solutions: readonly IClipAngles[] = shared ??
        solve(second, before.angles);
      // Only an open coordinate makes a solution depend on the state before it.
      if (solutions.every(({ open }) => !open.some((one) => one)))
        shared = solutions;
      solutions.forEach(({ angles, open }, index) => {
        let wound: readonly { readonly angles: readonly number[]; readonly key: string }[] = [
          { angles: [], key: `${index}` },
        ];
        angles.forEach((angle, axis) => {
          const turns: readonly { readonly angle: number; readonly key: string }[] = open[axis] || !winds[axis]
            ? [{ angle, key: open[axis] ? String(angle) : "" }]
            : listFullTurns(
                angle,
                ranges[axis]!,
                before.angles[axis]!,
                count - second,
              );
          wound = wound.flatMap((one) => turns.map((turn) => ({ angles: [...one.angles, turn.angle], key: `${one.key}|${turn.key}` })));
        });
        for (const one of wound) {
          const state: IState = step(before, one.angles, ranges, second === 0);
          const known: IState | undefined = next.get(one.key);
          if (!known || isBetter(state, known)) next.set(one.key, state);
        }
      });
    }
    states = [...next.values()];
    if (states.length !== 1 && second + 1 < count) continue;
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

/** One solution of one second with the best way to it. */
interface IState {
  readonly angles: readonly number[];
  readonly jumps: number;
  readonly outside: number;
  readonly change: number;
  before: IState | null;
}

function step(
  before: IState,
  angles: readonly number[],
  ranges: IClipBranchRequest["ranges"],
  first: boolean,
): IState {
  let { jumps, outside, change } = before;
  angles.forEach((angle, axis) => {
    const moved: number = Math.abs(angle - before.angles[axis]!);
    const { least, most } = ranges[axis]!;
    const excess: number = Math.max(angle - most, least - angle);
    if (!first && moved > 90) ++jumps;
    if (excess > CLIP_DEGENERATE) outside += excess;
    change += moved;
  });
  return { angles, jumps, outside, change, before };
}

function isBetter(one: IState, other: IState): boolean {
  if (one.jumps !== other.jumps) return one.jumps < other.jumps;
  if (one.outside !== other.outside) return one.outside < other.outside;
  return one.change < other.change;
}

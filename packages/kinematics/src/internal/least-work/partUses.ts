import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IBaseUse } from "./IBaseUse";

/**
 * Give each second to one base where two state the same coordinate and none takes over by a ramp.
 *
 * The one whose statement stands first keeps its time. The other one counts before and
 * behind it, which is told.
 *
 * @param name Name of what they state.
 * @param uses In order of their begin.
 */
export function partUses(
  name: string,
  uses: readonly IBaseUse[],
  findings: StagedFinding[],
): readonly IBaseUse[] {
  if (uses.length < 2) return uses;
  const parted: IBaseUse[] = [];
  // Only right remainders have to be merged back among the later beginnings.
  const later: IBaseUse[] = [];
  let at = 0;
  while (at < uses.length || later.length) {
    const second = later.length && (at === uses.length || before(later[0]!, uses[at]!))
      ? take()
      : uses[at++]!;
    const first = parted.at(-1);
    if (!first || second.ramp !== 0 || second.interval.start >= first.interval.end) {
      parted.push(second);
      continue;
    }
    const [keeps, gives]: readonly [IBaseUse, IBaseUse] = first.order < second.order
      ? [first, second]
      : [second, first];
    findings.push(stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
      kind: "conflict",
      value: `${second.interval.start} s`,
      expected: "One base at a time for each coordinate, or a ramp over which the later one takes over",
      reason: `${first.name} and ${second.name} both state ${name} from ${second.interval.start} to ${Math.min(first.interval.end, second.interval.end)} s. There ${keeps.name} counts, which is stated first.`,
      fix: `End ${first.name} where ${second.name} begins, or give ${second.name} a ramp.`,
    }));
    const { start, end } = gives.interval;
    if (gives === first) {
      parted.pop();
      if (start < keeps.interval.start)
        parted.push({ ...gives, interval: { start, end: keeps.interval.start } });
      // Removing an entire ramp can expose a conflict with the preceding base.
      insert(keeps);
    }
    if (keeps.interval.end < end)
      insert({ ...gives, interval: { start: keeps.interval.end, end }, yields: true });
  }
  return parted;

  function before(a: IBaseUse, b: IBaseUse): boolean {
    return a.interval.start < b.interval.start ||
      (a.interval.start === b.interval.start && a.order < b.order);
  }

  function insert(one: IBaseUse): void {
    let i = later.length;
    while (i > 0) {
      const parent = (i - 1) >>> 1;
      if (!before(one, later[parent]!)) break;
      later[i] = later[parent]!;
      i = parent;
    }
    later[i] = one;
  }

  function take(): IBaseUse {
    const first = later[0]!;
    const last = later.pop()!;
    if (later.length === 0) return first;
    let i = 0;
    while (2 * i + 1 < later.length) {
      let child = 2 * i + 1;
      if (child + 1 < later.length && before(later[child + 1]!, later[child]!)) ++child;
      if (!before(later[child]!, last)) break;
      later[i] = later[child]!;
      i = child;
    }
    later[i] = last;
    return first;
  }
}

import type {
  IAutoMovieContourLoft64,
  IAutoMovieNearestContourIntervals64,
} from "@automovie/interface";

import { prepareContourEventBrackets64 } from "./prepareContourEventBrackets64";
import { prepareLoopSeparation64 } from "./prepareLoopSeparation64";

type ISectionLoop = IAutoMovieContourLoft64.ISectionLoop;

/** Two loops of one winding that no event joins. */
interface IPair {
  /** Loop on the lower section. */
  readonly i: number;

  /** Loop on the upper section. */
  readonly j: number;
}

/** An interval whose events are grouped and whose pairs are not yet joined. */
interface IDraft {
  readonly beforeMm: number;
  readonly afterMm: number;

  /** The groups found so far. */
  readonly groups: IAutoMovieContourLoft64.IIncidenceGroup[];
  readonly below: readonly ISectionLoop[];
  readonly above: readonly ISectionLoop[];

  /** Loops already in a group. */
  readonly usedBelow: Set<number>;
  readonly usedAbove: Set<number>;

  /** Pairs in the order of their loops, lower section first. */
  readonly pairs: readonly IPair[];
}

/**
 * Join each loop to its nearest unused loop of the same winding on the next
 * section, closest pair first. A loop left alone is an unsupported group.
 *
 * Distances that rounding cannot tell apart count as equal, and equal pairs
 * keep the order of their loops.
 */
export function nearestContourIntervals64(
  input: IAutoMovieNearestContourIntervals64,
): IAutoMovieContourLoft64.IInterval[] {
  const { sections, events, samples }: IAutoMovieNearestContourIntervals64 =
    input;
  const between: ReturnType<typeof prepareContourEventBrackets64> =
    prepareContourEventBrackets64(events);
  const drafts: IDraft[] = [];
  // A sole pair is joined whatever its distance. Several need theirs to choose
  // and to order the groups.
  const competing: Set<ISectionLoop> = new Set();
  for (let k: number = 0; k + 1 < sections.length; ++k) {
    const draft: IDraft = draftInterval(
      sections[k]!,
      sections[k + 1]!,
      events,
      between,
    );
    drafts.push(draft);
    if (draft.pairs.length > 1)
      for (const { i, j } of draft.pairs)
        competing.add(draft.below[i]!).add(draft.above[j]!);
  }
  const separation: ReturnType<typeof prepareLoopSeparation64> =
    prepareLoopSeparation64(competing, samples);
  for (const draft of drafts) {
    joinPairs(draft, separation);
    leaveUnused(draft);
  }
  return drafts.map(
    ({ beforeMm, afterMm, groups }: IDraft): IAutoMovieContourLoft64.IInterval => ({
      beforeMm,
      afterMm,
      groups,
    }),
  );
}

/** Group the loops of each event and list the pairs of the others. */
function draftInterval(
  lower: IAutoMovieContourLoft64.ISection,
  upper: IAutoMovieContourLoft64.ISection,
  events: readonly IAutoMovieContourLoft64.IEvent[],
  between: ReturnType<typeof prepareContourEventBrackets64>,
): IDraft {
  const below: readonly ISectionLoop[] = lower.loops;
  const above: readonly ISectionLoop[] = upper.loops;
  const groups: IAutoMovieContourLoft64.IIncidenceGroup[] = [];
  const usedBelow: Set<number> = new Set();
  const usedAbove: Set<number> = new Set();
  for (const ordinal of between(lower.coordinateMm, upper.coordinateMm)) {
    const { before, after }: IAutoMovieContourLoft64.IEvent = events[ordinal]!;
    groups.push({ before, after, supported: true, reason: null });
    for (const i of before) usedBelow.add(i);
    for (const j of after) usedAbove.add(j);
  }
  const pairs: IPair[] = [];
  for (let i: number = 0; i < below.length; ++i) {
    if (usedBelow.has(i)) continue;
    const { winding }: ISectionLoop = below[i]!;
    for (let j: number = 0; j < above.length; ++j)
      if (!usedAbove.has(j) && above[j]!.winding === winding)
        pairs.push({ i, j });
  }
  return {
    beforeMm: lower.coordinateMm,
    afterMm: upper.coordinateMm,
    groups,
    below,
    above,
    usedBelow,
    usedAbove,
    pairs,
  };
}

/** Join the closest free pair until none is left. */
function joinPairs(
  { groups, below, above, usedBelow, usedAbove, pairs }: IDraft,
  { distance, resolution }: ReturnType<typeof prepareLoopSeparation64>,
): void {
  const ranked: { pair: IPair; order: number; distance: number }[] = pairs.map(
    (pair: IPair, order: number) => ({
      pair,
      order,
      distance:
        pairs.length > 1 ? distance(below[pair.i]!, above[pair.j]!) : 0,
    }),
  );
  ranked.sort((a, b): number => a.distance - b.distance);
  const free = ({ i, j }: IPair): boolean =>
    !usedBelow.has(i) && !usedAbove.has(j);
  for (let at: number = 0; at < ranked.length; ) {
    let next: (typeof ranked)[number] = ranked[at]!;
    if (!free(next.pair)) {
      ++at;
      continue;
    }
    const limit: number = next.distance + resolution;
    for (let k: number = at + 1; k < ranked.length; ++k) {
      const other: (typeof ranked)[number] = ranked[k]!;
      if (other.distance > limit) break;
      if (other.order < next.order && free(other.pair)) next = other;
    }
    const { i, j }: IPair = next.pair;
    usedBelow.add(i);
    usedAbove.add(j);
    groups.push({ before: [i], after: [j], supported: true, reason: null });
  }
}

/** Report each loop that no group holds. */
function leaveUnused({
  groups,
  below,
  above,
  usedBelow,
  usedAbove,
}: IDraft): void {
  const reason: string =
    "No loop of the same winding is left on the other section";
  for (let i: number = 0; i < below.length; ++i)
    if (!usedBelow.has(i))
      groups.push({ before: [i], after: [], supported: false, reason });
  for (let j: number = 0; j < above.length; ++j)
    if (!usedAbove.has(j))
      groups.push({ before: [], after: [j], supported: false, reason });
}

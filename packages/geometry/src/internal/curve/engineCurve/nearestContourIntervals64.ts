import type {
  IAutoMovieContourLoft64,
  IAutoMovieNearestContourIntervals64,
} from "@automovie/interface";

import { popBinaryMinHeap } from "../../priority-queue/popBinaryMinHeap";
import { pushBinaryMinHeap } from "../../priority-queue/pushBinaryMinHeap";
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

/** A sampled distance or a lower bound with the next sample still pending. */
interface ICandidate {
  readonly pair: IPair;
  readonly order: number;
  distance: number;
  complete: boolean;
  resume: ((limit: number) => number) | undefined;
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
  { lower, start, resolution }: ReturnType<typeof prepareLoopSeparation64>,
): void {
  if (!pairs.length) return;
  if (pairs.length === 1) {
    join(pairs[0]!);
    return;
  }
  function free({ i, j }: IPair): boolean {
    return !usedBelow.has(i) && !usedAbove.has(j);
  }
  function earlier(a: ICandidate, b: ICandidate): boolean {
    return a.order < b.order;
  }
  function nearer(a: ICandidate, b: ICandidate): boolean {
    return a.distance < b.distance ||
      (a.distance === b.distance && earlier(a, b));
  }
  const pending: ICandidate[] = [];
  for (let order: number = 0; order < pairs.length; ++order) {
    const pair: IPair = pairs[order]!;
    pushBinaryMinHeap(
      pending,
      {
        pair,
        order,
        distance: lower(below[pair.i]!, above[pair.j]!),
        complete: false,
        resume: undefined,
      },
      nearer,
    );
  }

  // Once a pair enters the tie interval it stays eligible until used.
  // Removing loops can only increase the closest free distance. Index
  // eligible pairs by both distance and declaration to avoid rescanning ties.
  const active: ICandidate[] = [];
  const ties: ICandidate[] = [];
  for (;;) {
    while (active.length && !free(active[0]!.pair))
      popBinaryMinHeap(active, nearer);
    let limit: number = active.length
      ? active[0]!.distance + resolution
      : Infinity;
    while (pending.length && pending[0]!.distance <= limit) {
      const candidate: ICandidate = popBinaryMinHeap(pending, nearer);
      if (!free(candidate.pair)) continue;
      if (candidate.complete) {
        // No unmeasured pair can be closer than this heap minimum.
        pushBinaryMinHeap(active, candidate, nearer);
        pushBinaryMinHeap(ties, candidate, earlier);
        limit = Math.min(limit, candidate.distance + resolution);
        continue;
      }
      const { i, j } = candidate.pair;
      candidate.resume ??= start(below[i]!, above[j]!);
      candidate.distance = candidate.resume(limit);
      if (candidate.distance <= limit) {
        candidate.complete = true;
        candidate.resume = undefined;
        limit = Math.min(limit, candidate.distance + resolution);
      }
      pushBinaryMinHeap(pending, candidate, nearer);
    }
    while (ties.length && !free(ties[0]!.pair))
      popBinaryMinHeap(ties, earlier);
    if (!ties.length) return;
    join(popBinaryMinHeap(ties, earlier).pair);
  }

  function join({ i, j }: IPair): void {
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

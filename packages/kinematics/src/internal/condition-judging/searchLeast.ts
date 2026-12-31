import type {
  IAutoMovieJudgement,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { listLeaves } from "../motion-measuring/listLeaves";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { ILeafPart } from "./ILeafPart";
import { combineMisses } from "./combineMisses";
import { cutWindows } from "./cutWindows";
import { decideWindow } from "./decideWindow";
import { prepareLeaf } from "./prepareLeaf";
import { readParts } from "./readParts";
import { walkMisses } from "./walkMisses";

/**
 * Tell how near a predicate came to be true over a time in which it never was.
 *
 * What is returned was read at its second, and no other second is nearer by more than a
 * quarter of the tolerance. The deciding measure gives the number: of parts that all have to
 * be true the one that is missed most there, and of parts of which one is enough the one
 * that is missed least.
 *
 * @returns One window over the whole time.
 */
export function searchLeast(
  context: IMeasureContext,
  readers: readonly IMeasureReader[],
  predicate: IMeasurePredicate,
  interval: IAutoMovieMotionInterval,
): IAutoMovieJudgement.IWindow {
  const { time } = context.staging.staging.tolerance;
  const declared: readonly IPredicateLeaf[] = listLeaves(predicate);
  const numbers: ReadonlyMap<IPredicateLeaf, number> = new Map(
    declared.map((leaf, number) => [leaf, number]),
  );
  const leaves: readonly IJudgedLeaf[] = declared.map((leaf) =>
    prepareLeaf(context, readers, leaf, interval, "right"),
  );
  const combine = (parts: readonly (ILeafPart | null)[]): IEnclosed => combineMisses(
    predicate,
    readParts(numbers, parts),
  );
  const known: readonly (readonly ILeafPart[])[] = leaves.map((leaf) =>
    leaf.ask(interval),
  );

  let [least, second]: [number, number] = [Infinity, interval.start];
  let by: ILeafPart["by"] = "proof";
  let nearest: readonly (ILeafPart | null)[] = leaves.map(() => null);
  let lacking: { readonly measure: number | null; readonly missing: string } | null = null;
  // For a top-level conjunction, evaluate cheaper direct leaves first so any leaf
  // already proven worse than `least` (and above 1) skips costly leaves on that span.
  const directAllLeaves: ReadonlySet<number> | null =
    "of" in predicate && predicate.type === "all"
      ? new Set(
          predicate.of
            .filter((child): child is IPredicateLeaf => !("of" in child))
            .map((leaf) => numbers.get(leaf)!),
        )
      : null;
  const evalOrder: readonly number[] =
    directAllLeaves !== null && directAllLeaves.size > 0 && leaves.length > 1
      ? Array.from({ length: leaves.length }, (_, i) => i).sort((a, b) => {
          const aDirect: number = directAllLeaves.has(a) ? 0 : 1;
          const bDirect: number = directAllLeaves.has(b) ? 0 : 1;
          if (aDirect !== bDirect) return aDirect - bDirect;
          return leaves[a]!.cost - leaves[b]!.cost;
        })
      : Array.from({ length: leaves.length }, (_, i) => i);
  type EvaluatedSpan = {
    readonly parts: readonly (ILeafPart | null)[];
    readonly pruned: boolean;
  };
  walkMisses<EvaluatedSpan>(
    cutWindows(known, interval, combine).map((window) => window.interval),
    null,
    (start, end, before) => {
      const parts: (ILeafPart | null)[] = new Array<ILeafPart | null>(leaves.length);
      if (before !== null) {
        for (let i: number = 0; i < leaves.length; ++i) parts[i] = before.parts[i]!;
      } else {
        parts.fill(null);
      }
      for (let oi: number = 0; oi < evalOrder.length; ++oi) {
        const index: number = evalOrder[oi]!;
        const part: ILeafPart = leaves[index]!.enclose(
          start,
          end,
          before?.parts[index] ?? null,
        );
        parts[index] = part;
        if (
          directAllLeaves !== null &&
          directAllLeaves.has(index) &&
          part.missing === null &&
          part.miss.least > 1 &&
          part.miss.least >= least
        )
          return { parts, pruned: true };
      }
      return { parts, pruned: false };
    },
    ({ parts, pruned }, { start, end }) => {
      if (pruned) return "go";
      const evaluated: readonly ILeafPart[] = parts as readonly ILeafPart[];
      const miss: IEnclosed = combine(evaluated);
      const open: number = evaluated.findIndex(({ missing }) => missing !== null);
      if (open >= 0 && miss.least <= 1)
        lacking ??= { measure: leaves[open]!.measure, missing: evaluated[open]!.missing! };
      if (evaluated.some((part) => part.by === "samples")) by = "samples";
      // The end that is nearer stands for the span, so the deciding measure is asked there.
      for (
        const [value, at, key] of
        [[miss.first, start, "first"], [miss.last, end, "last"]] as const
      )
        if (value < least) {
          [least, second] = [value, at];
          nearest = evaluated.map((part) => ({ ...part, miss: { least: part.miss[key], most: part.miss[key], first: part.miss[key], last: part.miss[key] } }));
        }
      return miss.least >= least - 0.25 || end - start <= time ? "go" : "halve";
    },
  );
  if (lacking !== null) {
    const { measure, missing }: { readonly measure: number | null; readonly missing: string } = lacking;
    return {
      interval,
      measure,
      worst: null,
      outcome: { type: "untested", missing },
    };
  }
  const [deciding] = decideWindow(
    predicate,
    readParts(numbers, nearest),
    (leaf) => leaves[numbers.get(leaf)!]!.cost,
  );
  const leaf: IJudgedLeaf = leaves[numbers.get(deciding!)!]!;
  if (leaf.measure === null || least === Infinity)
    // Something that is there or not has no size, so the whole searched time is missing.
    return { interval, measure: null, worst: second, outcome: { type: "nearest", remains: { value: interval.end - interval.start, unit: "s" }, against: [] } };
  const remains = { value: least * leaf.tolerance, unit: leaf.unit };
  return {
    interval,
    measure: leaf.measure,
    worst: second,
    outcome: least > 1
      ? { type: "nearest", remains, against: [] }
      : { type: "met", remains, by },
  };
}

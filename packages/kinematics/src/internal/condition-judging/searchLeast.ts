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
  walkMisses<readonly ILeafPart[]>(
    cutWindows(known, interval, combine).map((window) => window.interval),
    null,
    (start, end, before) => leaves.map((leaf, index) => leaf.enclose(start, end, before?.[index] ?? null)),
    (parts, { start, end }) => {
      const miss: IEnclosed = combine(parts);
      const open: number = parts.findIndex(({ missing }) => missing !== null);
      if (open >= 0 && !(miss.least > 1))
        lacking ??= { measure: leaves[open]!.measure, missing: parts[open]!.missing! };
      if (parts.some((part) => part.by === "samples")) by = "samples";
      // The end that is nearer stands for the span, so the deciding measure is asked there.
      for (
        const [value, at, key] of
        [[miss.first, start, "first"], [miss.last, end, "last"]] as const
      )
        if (value < least) {
          [least, second] = [value, at];
          nearest = parts.map((part) => ({ ...part, miss: { least: part.miss[key], most: part.miss[key], first: part.miss[key], last: part.miss[key] } }));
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
  if (leaf.measure === null || !(least < Infinity))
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

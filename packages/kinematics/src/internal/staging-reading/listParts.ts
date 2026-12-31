import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingExclusion } from "./IReadingExclusion";
import type { IReadingOrder } from "./IReadingOrder";
import type { IReadingPart } from "./IReadingPart";
import { findCallers } from "./findCallers";
import { findMoment } from "./findMoment";
import { isBefore } from "./isBefore";
import { orderDistance } from "./orderDistance";

/**
 * The times that the exclusions of a relation leave to it, in their order.
 *
 * Exclusions between which the text leaves no time count as one. Where it does not tell, the part
 * between them stands and does not happen when it turns out to have no time.
 *
 * @param report Takes the finding of an exclusion that ends before an earlier one.
 * @returns None where no exclusion takes anything away, or where a moment was not found.
 */
export function listParts(
  order: IReadingOrder,
  entry: IReadingEntry,
  except: readonly IReadingExclusion[],
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
): readonly Omit<IReadingPart, "whole">[] {
  const { reading } = order;
  const { segments } = entry;
  const [begin, end] = (["begin", "end"] as const).map((side): number =>
    findMoment(reading, entry, { type: "whole", entry, side }, segments),
  ) as [number, number];
  const momentOf = (
    index: number,
    field: "from" | "to",
    stated: IAutoMovieInstantReference | null,
  ): number =>
    stated === null
      ? 1
      : findMoment(reading, entry, stated, [...segments, "except", except[index]!.origin, field]);
  const exclusions: readonly IBlock[] = except.map(
    ({ value: { from, to } }, index: number): IBlock => ({
      first: index,
      last: index,
      begin: momentOf(index, "from", from),
      end: momentOf(index, "to", to),
    }),
  );
  if ([begin, end, ...exclusions.flatMap((one) => [one.begin, one.end])].some((moment) => moment < 0))
    return [];

  // Bounds that contradict each other, such as those that only a call lets go, tell no order.
  const isSound = (moment: number): boolean => orderDistance(order, moment, moment) <= 0;
  const tells = (first: number, second: number): boolean | null =>
    first === second || (isSound(first) && isSound(second))
      ? isBefore(order, first, second)
      : null;
  const blocks: IBlock[] = [];
  exclusions.forEach((one: IBlock, index: number): void => {
    const former: IBlock | undefined = exclusions[index - 1];
    if (former !== undefined && tells(former.end, one.end) === false)
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "conflict",
        segments: [...segments, "except", except[index]!.origin, "to"],
        expected: "An end that is not before that of the exclusion listed before it",
        reason: `Exclusion ${except[index]!.origin} of "${entry.node.id}" ends before exclusion ${except[index - 1]!.origin}, so they do not follow each other.`,
        fix: "List the exclusions in the order of time, and join two that overlap.",
      });
    if (
      tells(one.end, one.begin) === true ||
      tells(one.end, begin) === true ||
      tells(end, one.begin) === true
    )
      return;
    let block: IBlock = one;
    for (
      let known: IBlock | undefined = blocks.at(-1);
      known !== undefined && tells(block.begin, known.end) === true;
      known = blocks.at(-1)
    ) {
      blocks.pop();
      // The earlier begin counts. Where the text does not tell which one is, the listed order does.
      if (tells(known.begin, block.begin) !== false)
        block = { ...block, first: known.first, begin: known.begin };
    }
    blocks.push(block);
  });
  if (blocks.length === 0) return [];

  const parts: Omit<IReadingPart, "whole">[] = [];
  const add = (
    from: number | null,
    to: number | null,
    begins: number,
    ends: number,
  ): void => {
    if (tells(ends, begins) !== true)
      parts.push({ from, to, ordered: tells(begins, ends) === true, empty: false });
  };
  blocks.forEach((block: IBlock, index: number): void => {
    const former: IBlock | undefined = blocks[index - 1];
    add(former?.last ?? null, block.first, former?.end ?? begin, block.begin);
  });
  const { last, end: over } = blocks.at(-1)!;
  add(last, null, over, end);
  // Whoever names the end of a relation that is called off needs a statement that owns it.
  if (
    parts.at(-1)?.to !== null &&
    (parts.length === 0 || findCallers(entry).length > 0)
  )
    parts.push({ from: null, to: null, ordered: true, empty: true });
  return parts;
}

/** Exclusions that follow each other without a time between them. */
interface IBlock {
  /** Place of the one with whose begin it begins. */
  readonly first: number;

  /** Place of the one with whose end it ends. */
  readonly last: number;

  /** Number of the moment of its begin. */
  readonly begin: number;

  /** Number of the moment of its end. */
  readonly end: number;
}

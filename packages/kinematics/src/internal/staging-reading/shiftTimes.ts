import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingManner,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { admitManner } from "./admitManner";
import { findManners } from "./findManners";
import { readNumber } from "./readNumber";

/**
 * Write the seconds by which manners move single moments.
 *
 * A statement shifts the moments that it names as its begin and its end. One with an offset
 * goes with the moment from which it is counted, and one at a share with both around it. The
 * draw belongs to whoever owns the moment, so two statements that begin at one instant move
 * it once.
 */
export function shiftTimes(
  reading: IReading,
  statements: readonly IAutoMovieResolvedStatement[],
): void {
  const { report, entries, moments, bases, named } = reading;
  const events: ReadonlySet<number> = new Set(
    entries.flatMap(
      ({ node, moment }): readonly number[] => (node.type === "instant" && node.at?.type === "event"
        ? [moment]
        : []),
    ),
  );
  const shifts: Map<number, readonly [seconds: number, manner: IReadingEntry]> = new Map();
  for (const entry of entries) {
    const { node, number } = entry;
    if (number < 0 || node.type === "manner" || node.type === "condition")
      continue;
    if (entry.part !== undefined && entry.part.whole.entries[0] !== entry) continue;
    const manner: IReadingEntry | null = admitManner(
      reading,
      entry,
      entry.segments,
      "a shift in time",
      findManners(
        reading,
        entry,
        ({ shift }): boolean => shift?.time !== undefined,
      ),
    );
    if (manner === null) continue;
    // One manner bears on a relation as a whole, so it moves the edges of all its parts.
    const edges: readonly number[] = (entry.part?.whole.entries ?? [entry]).flatMap(
      (one): readonly number[] => {
        const { from, to } = statements[one.number]!;
        return [rootOf(from), rootOf(to)];
      },
    );
    for (const moment of new Set(edges)) shift(entry, manner, moment);
  }
  for (const [moment, [seconds]] of shifts)
    moments[moment] =
    { ...moments[moment]!, shift: seconds };

  function rootOf(moment: number): number {
    const source: number | undefined = named.get(moment) ?? bases.get(moment);
    return source === undefined ? moment : rootOf(source);
  }

  function shift(
    entry: IReadingEntry,
    manner: IReadingEntry,
    moment: number,
  ): void {
    const { statement: owner, second, between } = moments[moment]!;
    if (owner === null || between !== null) return;
    const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = [...manner.segments, "shift", "time"];
    const name: string = owner.path.join("/");
    if (second !== null) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        warning: true,
        kind: "conflict",
        segments,
        value: name,
        expected: "A moment without a stated second",
        reason: `The second of "${name}" is stated, so "${manner.node.id}" does not move it.`,
        fix: "State bounds in place of the second, or leave the instant out of the manner.",
      });
      return;
    }
    if (events.has(moment)) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        told: true,
        kind: "unsupported",
        segments,
        value: name,
        expected: "A moment that is no event",
        reason: `"${name}" comes when its condition becomes true, so nothing can move it.`,
        fix: "Let the manner bear on an instant that follows the event.",
      });
      return;
    }
    const { time } = (manner.node as IAutoMovieStagingManner).shift!;
    const seconds: number = readNumber(
      reading,
      { ...entry, address: owner },
      segments,
      time!,
      { unit: "s" },
    );
    const known: readonly [seconds: number, manner: IReadingEntry] | undefined = shifts.get(
      moment,
    );
    if (known === undefined) shifts.set(moment, [seconds, manner]);
    else if (known[0] !== seconds)
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        told: true, kind: "conflict", segments, value: name, expected: `One shift of "${name}"`,
        reason: `"${known[1].node.id}" moves "${name}" by ${known[0]} s and "${manner.node.id}" by ${seconds} s. The first one counts.`, fix: "Let one of both leave the statement out, or state equal shifts.",
      });
  }
}

import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IWholeStatement } from "./IWholeStatement";
import type { PlainStatement } from "./PlainStatement";
import { boundStatement } from "./boundStatement";
import { completeStatement } from "./completeStatement";
import { cutRelation } from "./cutRelation";
import { findCallers } from "./findCallers";
import { findMoment } from "./findMoment";
import { findStop } from "./findStop";
import { momentFields } from "./momentFields";
import { placeParts } from "./placeParts";
import { prepareWindow } from "./prepareWindow";
import { rankStatement } from "./rankStatement";
import { readFields } from "./readFields";
import { readWhole } from "./readWhole";
import { tieMoments } from "./tieMoments";

/**
 * Read one occurrence of a statement: its numbers, its symmetries, its names, what more
 * than one field decides, its defaults and its bounds. Each step runs when those before it
 * found no fault, so one fault is told once.
 *
 * A relation with exclusions is read once as a whole and then cut to the time of the occurrence.
 */
export function readStatement(
  reading: IReading,
  entry: IReadingEntry,
): IAutoMovieResolvedStatement | null {
  if (reading.closed) prepareWindow(reading, entry)?.(tieMoments(reading));
  const { address, segments, node, part } = entry;
  const { errors } = reading.report;
  const before: number = errors.length;
  const whole: IWholeStatement | null | undefined = node.type === "relation" && node.except !== undefined
    ? readWhole(reading, entry)
    : undefined;
  if (whole === null) return null;
  const statement: PlainStatement | null = whole === undefined
    ? readFields(reading, entry)
    : whole.statement.type === "relation"
      ? cutRelation(whole.statement, part)
      : whole.statement;
  if (statement === null) return null;
  const stops: readonly number[] = findCallers(entry).map(
    (caller: IReadingEntry): number => findStop(reading, caller),
  );
  const [from, to] = ends();
  const parts: INamedParts | null = placeParts(reading, entry, statement);
  if (parts === null || errors.length > before) return null;
  const full: IWholeStatement | null = whole === undefined
    ? completeStatement(reading, entry, statement, parts)
    : { ...whole, statement };
  if (full === null) return null;
  // A part without a time begins where it ends.
  const moved: INamedParts = part?.empty === true
    ? { ...parts, moments: Int32Array.of(parts.moments[1]!, ...parts.moments.subarray(1)) }
    : parts;
  if (reading.closed === false)
    boundStatement(reading, entry, full.statement, from, to, moved);
  return {
    address,
    location: node.location,
    statement: full.statement,
    ...(full.materialFriction ? { materialFriction: true as const } : {}),
    from,
    to,
    cuts: Int32Array.from(new Set(stops)),
    ...(part !== undefined && part.whole.entries[0] !== entry ? { continues: true as const } : {}),
    ...moved,
    rank: rankStatement(reading, entry, full.statement),
  };

  function ends(): readonly [number, number] {
    if (
      node.type === "instant" ||
      node.type === "group" ||
      node.type === "cycle"
    )
      return [entry.moment, entry.moment];
    if (stops.length > 0 || part !== undefined)
      return [ownEdge("begin"), ownEdge("end")];
    const [first, last] = momentFields(node).map(([field, moment]): number =>
      moment === null
        ? 1
        : findMoment(reading, entry, moment, [...segments, ...field]),
    ) as [number, number];
    return [first, last];
  }

  function ownEdge(side: "begin" | "end"): number {
    return findMoment(
      reading,
      entry,
      { type: "own", entry, side },
      segments,
    );
  }
}

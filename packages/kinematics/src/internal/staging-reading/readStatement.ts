import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingCycle,
} from "@automovie/interface";

import type { IMirror } from "./IMirror";
import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainStatement } from "./PlainStatement";
import { boundStatement } from "./boundStatement";
import { checkStatement } from "./checkStatement";
import { fillDefaults } from "./fillDefaults";
import { fillHold } from "./fillHold";
import { findCallers } from "./findCallers";
import { findMirror } from "./findMirror";
import { findMoment } from "./findMoment";
import { findStop } from "./findStop";
import { foldShifts } from "./foldShifts";
import { mirrorStatement } from "./mirrorStatement";
import { momentFields } from "./momentFields";
import { nameParts } from "./nameParts";
import { rankStatement } from "./rankStatement";
import { readNumbers } from "./readNumbers";
import { shiftPasses } from "./shiftPasses";
import { shiftPlace } from "./shiftPlace";

/**
 * Read one occurrence of a statement: its numbers, its symmetries, its names, what more
 * than one field decides, its defaults and its bounds. Each step runs when those before it
 * found no fault, so one fault is told once.
 */
export function readStatement(
  reading: IReading,
  entry: IReadingEntry,
): IAutoMovieResolvedStatement | null {
  const { address, segments, node, symmetries } = entry;
  const { errors } = reading.report;
  const before: number = errors.length;
  let statement: PlainStatement = fillHold(
    reading,
    foldShifts(readNumbers(reading, entry)),
  );
  const own: readonly (readonly [IAutoMovieStagingCycle.ISymmetry, Reading.ReadingPath])[] =
    (statement.type === "base" || statement.type === "keys") && statement.symmetry !== undefined
      ? [[{ body: statement.body, symmetry: statement.symmetry }, segments]]
      : [];
  for (
    const [symmetry, place] of
    [...own, ...symmetries.map((one) => [one, segments] as const)]
  ) {
    const mirror: IMirror | null = findMirror(reading, place, symmetry);
    if (mirror === null) return null;
    statement = mirrorStatement(reading, mirror, segments, statement, {
      entry,
      symmetry,
    });
  }
  if (own.length > 0) {
    const { symmetry: _applied, ...rest } = statement as Extract<PlainStatement, { readonly type: "base" | "keys" }>;
    statement = rest;
  }
  if (errors.length > before) return null;
  statement = shiftPlace(reading, entry, statement);
  const stops: readonly number[] = findCallers(entry).map(
    (caller: IReadingEntry): number => findStop(reading, caller),
  );
  const [from, to] = ends();
  const parts: INamedParts | null = nameParts(reading, entry, statement);
  if (parts === null || errors.length > before) return null;
  const moved: INamedParts = {
    ...parts,
    frames: shiftPasses(reading, entry, parts.frames),
  };
  checkStatement(reading, entry, statement, moved);
  if (errors.length > before) return null;
  const omitted: boolean =
    statement.type === "relation" && statement.friction === undefined;
  statement = fillDefaults(reading, segments, statement, moved);
  if (reading.closed === false)
    boundStatement(reading, entry, statement, from, to, moved);
  return {
    address,
    location: node.location,
    statement,
    ...(omitted && statement.type === "relation" && statement.friction !== undefined
      ? { materialFriction: true as const }
      : {}),
    from,
    to,
    cuts: Int32Array.from(new Set(stops)),
    ...moved,
    rank: rankStatement(reading, entry, statement),
  };

  function ends(): readonly [number, number] {
    if (
      node.type === "instant" ||
      node.type === "group" ||
      node.type === "cycle"
    )
      return [entry.moment, entry.moment];
    if (stops.length > 0) return [ownEdge("begin"), ownEdge("end")];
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
      { type: "edge", statement: node.id, side },
      segments,
    );
  }
}

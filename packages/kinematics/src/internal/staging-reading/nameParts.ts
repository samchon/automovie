import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieBodySet,
  IAutoMovieCoordinateReference,
  IAutoMovieInstantReference,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
  IAutoMovieStagingInterval,
  IAutoMovieStagingValue,
  IAutoMovieStagingWindow,
} from "@automovie/interface";

import type { IFrameNames } from "./IFrameNames";
import type { INamedParts } from "./INamedParts";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { PlainFrame } from "./PlainFrame";
import type { PlainStatement } from "./PlainStatement";
import { entryFrameNames } from "./entryFrameNames";
import { findBody } from "./findBody";
import { findMoment } from "./findMoment";
import { findStatements } from "./findStatements";
import { mapStatement } from "./mapStatement";
import { resolveBodySet } from "./resolveBodySet";
import { resolveCoordinate } from "./resolveCoordinate";
import { resolveFrame } from "./resolveFrame";

/** The other side of each group of solids. An empty group means all bodies that are not in it. */
const SIDES: Readonly<Record<string, string>> = {
  a: "b",
  b: "a",
  group: "volume",
  volume: "group",
};

/**
 * Turn every name in a statement into a number.
 *
 * @returns `null` when a name was not found, or belongs to a rig that was refused.
 */
export function nameParts(
  reading: IReading,
  entry: IReadingEntry,
  statement: PlainStatement,
): INamedParts | null {
  const { report } = reading;
  const names: IFrameNames = entryFrameNames(reading, entry);
  const frames: IAutoMovieResolvedFrame[] = [];
  const bodies: number[] = [];
  const sets: IAutoMovieResolvedSet[] = [];
  const statements: number[] = [];
  const moments: number[] = [];
  const coordinates: IAutoMovieResolvedCoordinateUse[] = [];
  let whole: boolean = true;
  mapStatement.walk(statement, entry.segments, (
    { field, value, segments, owners },
  ): void => {
    const holder = owners[owners.length - 1]!;
    switch (field.type) {
      case "frame":
        add(frames, resolveFrame(names, report, segments, value as PlainFrame));
        break;
      case "coordinate":
        addCoordinate(segments, value as IAutoMovieCoordinateReference);
        break;
      case "values":
        (value as readonly IAutoMovieStagingValue[]).forEach((
          { of, axis },
          index: number,
        ): void =>
          addCoordinate([...segments, index], { body: (statement as { readonly body: string }).body, of, ...(axis === undefined ? {} : { axis }) }));
        break;
      case "body":
        add(bodies, known(findBody(report, reading.bodies, segments, value as string)));
        break;
      case "set":
        sets.push(resolveBodySet(reading, segments, value as IAutoMovieBodySet, holder[SIDES[segments[segments.length - 1]!] ?? ""] as IAutoMovieBodySet | undefined));
        break;
      case "part": {
        const { body, part } = value as IAutoMovieBodySet.IPart;
        sets.push(resolveBodySet(reading, segments, { bodies: [body], only: [{ body, part }], carried: false }, undefined));
        break;
      }
      case "statement":
        addStatement(segments, value as string, holder["type"]);
        break;
      case "moment":
        addMoment(value as IAutoMovieInstantReference, segments);
        break;
      case "interval": case "window":
        addWindow(value as IAutoMovieStagingWindow, segments);
        break;
      // These fields hold plain values, or fields that the walk meets by themselves.
      case "bounds": case "directions": case "duration": case "list": case "measure": case "number": case "predicate":
      case "record": case "rotation": case "scalar": case "transform": case "union": case "until": case "value": case "vector":
        break;
    }
  });
  return whole
    ? {
        frames,
        sets,
        coordinates,
        bodies: Int32Array.from(bodies),
        statements: Int32Array.from(statements),
        moments: Int32Array.from(moments),
      }
    : null;

  function add<Part>(parts: Part[], part: Part | null): void {
    if (part === null) whole = false;
    else parts.push(part);
  }

  function known(number: number): number | null {
    return number < 0 ? null : number;
  }

  function addCoordinate(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    coordinate: IAutoMovieCoordinateReference,
  ): void {
    add(coordinates, resolveCoordinate(reading, segments, coordinate));
  }

  function addMoment(
    moment: IAutoMovieInstantReference,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): void {
    add(moments, known(findMoment(reading, entry, moment, segments)));
  }

  function addWindow(
    when: IAutoMovieStagingWindow | IAutoMovieStagingInterval,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): void {
    if (when.type === "moment") {
      addMoment(when.at, [...segments, "at"]);
      return void addMoment(when.at, [...segments, "at"]);
    }
    addMoment(when.from, [...segments, "from"]);
    if (when.to === null) moments.push(1);
    else addMoment(when.to, [...segments, "to"]);
  }

  function addStatement(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    id: string,
    reader: unknown,
  ): void {
    const all: readonly number[] = findStatements(
      reading,
      entry,
      segments,
      id,
    );
    if (statement.type === "manner") {
      for (const number of all) statements.push(number);
      return;
    }
    // A question names a relation once, by its first part, however many its exclusions leave.
    const found: readonly number[] = all.filter((number): boolean => {
      const { part } = reading.numbered[number]!;
      return part === undefined || part.whole.entries[0]!.number === number;
    });
    for (const number of found) statements.push(number);
    const node: IReadingEntry["node"] | undefined = reading.numbered[found[0] ??
      -1]?.node;
    const fits: boolean = found.length === 1 &&
      node !== undefined &&
      (reader === "active" ? node.type !== "instant" : node.type === "relation");
    if (fits || found.length === 0) return;
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "reference",
      segments,
      value: id,
      expected: reader === "active"
        ? "A statement with an interval"
        : "A relation",
      reason: `"${id}" is ${found.length === 1 ? `a ${node?.type}` : "no single statement"}.`,
      fix: reader === "active"
        ? "Name one of the statements that last."
        : "Name the relation whose surfaces are asked about.",
    });
  }
}

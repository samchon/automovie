import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { bodyLayout } from "./bodyLayout";
import { bodyReader } from "./bodyReader";
import { findMoment } from "./findMoment";
import { listNodes } from "./listNodes";
import { readLayers } from "./readLayers";
import { readStart } from "./readStart";
import { restValues } from "./restValues";

/**
 * Read when a body exists and how it begins. One that only a change begins which nobody has
 * taken stands at the end of the staging and has no start.
 *
 * @param statements The statements that were read, for the changes that begin and end bodies.
 */
export function readBody(
  reading: IReading,
  body: IAutoMovieStagingBody,
  index: number,
  statements: readonly IAutoMovieResolvedStatement[],
): IAutoMovieResolvedBody | null {
  const { report, rigs } = reading;
  const reader: IReadingEntry = bodyReader(reading, body, index);
  const segments: Reading.ReadingPath = reader.segments;
  const rig = rigs[index]!;
  const { exists, start, fixed = false, id } = body;
  let from: number = exists === undefined
    ? 0
    : findMoment(reading, reader, exists.from, [...segments, "exists", "from"]);
  let to: number = exists === undefined || exists.to === null
    ? 1
    : findMoment(reading, reader, exists.to, [...segments, "exists", "to"]);
  let begin: IAutoMovieResolvedBody.IStart | null = start === undefined || rig === null
    ? null
    : readStart(reading, reader, index, start);
  let [begun, ended]: [boolean, boolean] = [false, false];
  for (const { statement, frames, from: moment } of statements) {
    if (statement.type !== "replace") continue;
    if (statement.ends.includes(id)) {
      if (ended) twice("ends");
      else [to, ended] = [moment, true];
    }
    const place: number = statement.begins.findIndex(
      (one): boolean => one.body === id,
    );
    if (place < 0) continue;
    if (begun) {
      twice("begins");
      continue;
    }
    [from, begun] = [moment, true];
    if (rig !== null)
      begin =
        { in: frames[place]!, place: Reading.IDENTITY, velocity: null, values: restValues(rig), rates: new Float64Array(rig.coordinates.length) };
  }
  // A change in a group that nobody has taken begins the body never, or not yet.
  if (
    begun === false &&
    start === undefined &&
    exists === undefined &&
    listNodes(reading.staging.statements).some((
    node,
  ): boolean => node.type === "replace" && node.begins.some((
    one,
  ): boolean => one.body === id))
  )
    [from, to] = [1, 1];
  if (exists !== undefined && from === to && from >= 0)
    Reading.addFinding(report, {
      kind: "range", segments: [...segments, "exists"], value: id, expected: "A begin before the end", reason: `"${id}" begins and ends at one moment.`,
      fix: "Let it last, or remove it.",
    });
  if (
    rig !== null &&
    fixed === false &&
    rig.rig.links.some((
    { solids },
  ): boolean => solids.some((
    { kind },
  ): boolean => kind === "terrain"))
  )
    Reading.addFinding(report, {
      kind: "conflict", segments: [...segments, "fixed"], value: false, expected: "A body that stays",
      reason: `"${id}" holds a ground that is stated in the world, so it cannot move.`, fix: "State fixed.",
    });
  if (rig === null) return null;
  const simulates: readonly number[] | undefined = body.simulates?.flatMap((
    name: string,
    place: number,
  ): readonly number[] => {
    const found = bodyLayout(reading, index)?.names.frames.get(name);
    if (found?.kind === "loose") return [found.index];
    Reading.refuseName(report, [...segments, "simulates", place], name, "a loose part", (rig.rig.loose ?? []).map((one): string => one.id));
    return [];
  });
  return {
    id,
    rig,
    fixed,
    ...(simulates === undefined ? {} : { simulates }),
    ...(body.settles === undefined ? {} : { settles: body.settles }),
    ...(body.layers === undefined ? {} : { layers: readLayers(reading, reader, index, body.layers) }),
    start: begin,
    from,
    to,
  };

  function twice(what: string): void {
    Reading.addFinding(report, {
      told: true,
      kind: "duplicate",
      segments,
      value: id,
      expected: "One change that begins a body, and one that ends it",
      reason: `Two changes state "${id}" in ${what}. The first one counts.`,
      fix: "Give what comes later a body of its own.",
    });
  }
}

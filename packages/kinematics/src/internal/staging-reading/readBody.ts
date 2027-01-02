import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import type { IBodyChange } from "./IBodyChange";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { bodyLayout } from "./bodyLayout";
import { bodyReader } from "./bodyReader";
import { findBody } from "./findBody";
import { findMoment } from "./findMoment";
import { readLayers } from "./readLayers";
import { readStart } from "./readStart";
import { restValues } from "./restValues";

/**
 * Read when a body exists and how it begins. One that only a change begins which nobody has
 * taken stands at the end of the staging and has no start.
 *
 * @param changes The statements that were read and begin or end bodies.
 * @param begins Ids of all bodies that a declared change begins, taken or not.
 * @param placement How the default placement competes with a previous state at the opening.
 */
export function readBody(
  reading: IReading,
  body: IAutoMovieStagingBody,
  index: number,
  changes: readonly IBodyChange[],
  begins: ReadonlySet<string>,
  placement?: "placed" | "continued",
): IAutoMovieResolvedBody | null {
  const { report, rigs } = reading;
  const reader: IReadingEntry = bodyReader(reading, body, index);
  const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = reader.segments;
  const rig = rigs[index]!;
  const { exists, start, fixed = false, id } = body;
  let from: number = exists === undefined
    ? 0
    : findMoment(reading, reader, exists.from, [...segments, "exists", "from"]);
  let to: number = exists === undefined || exists.to === null
    ? 1
    : findMoment(reading, reader, exists.to, [...segments, "exists", "to"]);
  const beginsByChange = (start === undefined || placement !== undefined) &&
    exists === undefined && begins.has(id);
  let begin: IAutoMovieResolvedBody.IStart | null = start === undefined || rig === null ||
    beginsByChange || (placement === "continued" && from === 0)
    ? null
    : readStart(reading, reader, index, start);
  let [begun, ended]: [boolean, boolean] = [false, false];
  for (const { moment, frame } of changes) {
    if (frame === undefined) {
      if (ended) twice("ends");
      else [to, ended] = [moment, true];
      continue;
    }
    if (begun) {
      twice("begins");
      continue;
    }
    [from, begun] = [moment, true];
    if (rig !== null)
      begin =
        { in: frame, place: AutoMovieGeometryRigReadingOperations.IDENTITY, velocity: null, values: restValues(rig), rates: new Float64Array(rig.coordinates.length) };
  }
  // A change in a group that nobody has taken begins the body never, or not yet.
  if (!begun && beginsByChange) [from, to] = [1, 1];
  if (exists !== undefined && from === to && from >= 0)
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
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
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "conflict", segments: [...segments, "fixed"], value: false, expected: "A body that stays",
      reason: `"${id}" holds a ground that is stated in the world, so it cannot move.`, fix: "State fixed.",
    });
  if (rig === null) return null;
  // Resolve the occurrence's clock with the declaration, before a clearance
  // reader narrows the statement list to meetings. Existence is independent.
  const pickup = body.replaces?.from === undefined ? undefined
    : findMoment(reading, reader, body.replaces.from, [...segments, "replaces", "from"]);
  const simulates: readonly number[] | undefined = body.simulates?.flatMap((
    name: string,
    place: number,
  ): readonly number[] => {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "unsupported",
      segments: [...segments, "simulates", place],
      value: name,
      expected: "Authored secondary motion curves without loose dynamics simulation",
      reason: `Loose dynamics simulation of "${name}" is excluded from Kinematics.`,
      fix: "Remove `simulates` and animate secondary motion with authored curves or attachments.",
    });
    return [];
  });
  const fittings = body.fittings?.flatMap((
    { part, carrier, layer, during, closes }, place,
  ): readonly IAutoMovieResolvedBody.IFitting[] => {
    const path = [...segments, "fittings", place];
    const found = bodyLayout(reading, index)?.names.frames.get(part);
    const sheet = found?.kind === "loose" ? rig.rig.loose?.[found.index] : undefined;
    if (sheet?.type !== "sheet" || found?.kind !== "loose") {
      AutoMovieGeometryRigReadingOperations.refuseName(report, [...path, "part"], part, "a sheet",
        (rig.rig.loose ?? []).flatMap((one) => one.type === "sheet" ? [one.id] : []));
      return [];
    }
    const wearer = findBody(report, reading.bodies, [...path, "carrier"], carrier);
    const begin = findMoment(reading, reader, during.from, [...path, "during", "from"]);
    const end = during.to === null ? 1 : findMoment(reading, reader, during.to, [...path, "during", "to"]);
    if (closes !== undefined) AutoMovieGeometryRigReadingOperations.checkNumber(report, [...path, "closes"], closes, { least: 0, unit: "s" });
    if (wearer < 0 || begin < 0 || end < 0) return [];
    if (begin === end) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "range", segments: [...path, "during"], value: layer, expected: "A positive fitting interval",
        reason: "The sheet would lose its support at the moment it begins.",
        fix: "End the fit after it begins.",
      });
      return [];
    }
    return [{ part: found.index, carrier: wearer, layer, from: begin, to: end, ...(closes !== undefined && { closes }) }];
  });
  return {
    id,
    rig,
    fixed,
    ...(pickup !== undefined && pickup >= 0 ? { pickup } : {}),
    ...(simulates === undefined ? {} : { simulates }),
    ...(fittings?.length && { fittings }),
    ...(body.settles === undefined ? {} : { settles: body.settles }),
    ...(body.layers === undefined ? {} : { layers: readLayers(reading, reader, index, body.layers) }),
    start: begin,
    from,
    to,
  };

  function twice(what: string): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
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

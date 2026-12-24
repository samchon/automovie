import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export function supportExit(
  part: Extract<IHumanAction.Part, { type: "support" | "footwork" }>,
  row?: Pick<Reader.IAction, "instants" | "interval"> & Partial<Pick<Reader.IAction, "entryBase">>,
): Reader.IAction["exitBase"] {
  if (part.type === "footwork") return "standing";
  const { contacts, stances, flights, ends } = part.props;
  const times = new Map(
    row?.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const end = times.get("end");
  const stop = row?.interval.end ?? end;
  if (ends && stop === end) return ends;
  function atExit(start?: string, release?: string): boolean {
    if (stop === undefined) return !release || release === "end";
    return (start === undefined || times.get(start)! <= stop) &&
      (release === undefined ||
        times.get(release)! > stop ||
        (stop === end &&
        times.get(release) === end));
  }
  if (flights?.some((flight) => atExit(flight.start, flight.end)))
    return "airborne";
  const final = stances
    ? [...stances].reverse().find((s) => stop === undefined || atExit(s.time))?.contacts
    : contacts.filter((c) => atExit(c.start, c.end));
  if (!final?.length) return row?.entryBase ?? null;
  const types = new Set(final.map(({ effector }) => effector.type));
  if (types.has("back") || types.has("chest")) return "lying";
  if (types.has("pelvis")) return "seated";
  if (types.has("knee") || types.has("shin")) return "kneeling";
  if (types.has("foot")) return types.has("hand") ? "leaning" : "standing";
  if (final.every((c) => c.kind === "grip")) return "hanging";
  return null;
}

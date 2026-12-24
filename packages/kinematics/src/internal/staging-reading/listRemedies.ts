import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

/** Lists whose entries stand for themselves, so that the others keep their meaning without one. */
const LISTS: ReadonlySet<string | number | undefined> = new Set([
  "statements",
  "groups",
  "keys",
  "values",
  "own",
  "bounds",
  "begins",
  "on",
  "coordinates",
  "by",
  "layers",
  "patches",
  "lays",
  "costs",
]);

/** Errors that are assumed where the staging states none that can be used: metres, degrees and seconds. */
const TOLERANCES: Readonly<Record<string, number>> = {
  distance: 0.001,
  angle: 0.1,
  time: 0.001,
};

/**
 * List what can be done about a place that cannot be read, from what takes the least away to
 * what takes the most.
 *
 * A wish loses its approach, an instant what fixes it and a cycle its step before the whole
 * statement goes. A statement goes before the group around it. A body loses its start and its
 * time before it goes itself.
 */
export function listRemedies(
  text: object,
  segments: Reading.ReadingPath,
): readonly Reading.IReadingRemedy[] {
  const found: Reading.IReadingRemedy[] = [];
  let holder: Readonly<Record<string, unknown>> = {};
  let value: unknown = text;
  segments.forEach((segment: string | number, index: number): void => {
    const outer: Readonly<Record<string, unknown>> = holder;
    holder = (typeof value === "object" && value !== null ? value : {}) as Readonly<Record<string, unknown>>;
    value = holder[segment];
    const at: Reading.ReadingPath = segments.slice(0, index + 1);
    if (typeof segment === "number") {
      const list: string | number | undefined = segments[index - 1];
      const own: boolean = LISTS.has(list) || (list === "bodies" && index === 1)
        || (list === "members" && typeof value === "object" && value !== null && "statements" in value) || (list === "of" && outer["type"] === "manner");
      if (own) found.push({ at });
    } else if (index === 0) found.push(...ofStaging(segment, segments));
    else if (index === 2 && segments[0] === "bodies")
      found.push(...ofBody(segment, at, value));
    else found.push(...ofStatement(segment, at, holder, value));
  });
  return found.reverse();
}

/** What the staging states beside its bodies and statements. */
function ofStaging(
  field: string,
  segments: Reading.ReadingPath,
): readonly Reading.IReadingRemedy[] {
  if (field === "statements") return [{ at: ["statements"], to: [] }];
  if (field === "tolerance")
    return [{ at: segments, to: TOLERANCES[`${segments[1]}`] }];
  if (field === "clearance") return [{ at: ["clearance"], to: null }];
  return field === "end" ? [{ at: ["end"] }] : [];
}

/** A body without a place stands at the origin of the world. */
function ofBody(
  field: string,
  at: Reading.ReadingPath,
  value: unknown,
): readonly Reading.IReadingRemedy[] {
  if (field === "start")
    return [{ at, to: { in: { type: "world" }, place: Reading.IDENTITY } }, ...(value === undefined ? [] : [{ at }])];
  if (field === "exists" || field === "layers") return [{ at }];
  return field === "fixed" ? [{ at, to: true }] : [];
}

/** Fields without which a statement keeps its meaning. */
function ofStatement(
  field: string,
  at: Reading.ReadingPath,
  holder: Readonly<Record<string, unknown>>,
  value: unknown,
): readonly Reading.IReadingRemedy[] {
  if (value === undefined && field !== "until") return [];
  const { type } = holder;
  if (
    field === "approach" ||
    (field === "at" &&
    type === "instant") ||
    (field === "shift" &&
    type === "cycle")
  )
    return [{ at }];
  if (
    field === "at" &&
    typeof value === "object" &&
    value !== null &&
    "along" in value
  )
    return [{ at }];
  if (
    at[at.length -
    2] === "period" &&
    ["least", "most", "prefers"].includes(field)
  )
    return [{ at }];
  return field === "until" && type === "cycle"
    ? [{ at, to: { type: "passes", count: 1 } }]
    : [];
}

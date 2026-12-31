import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import { clampNumber } from "./clampNumber";

/** Fields that a rig may leave out, by the list of the rig in which they stand. */
const OPTIONAL: Readonly<Record<string, ReadonlySet<string>>> = {
  links: new Set(["contents", "drawn", "flow", "round", "sides"]),
  joints: new Set([
    "breaks",
    "force",
    "moment",
    "rangeBy",
    "comfort",
    "stiffness",
    "damping",
    "friction",
    "speed",
    "acceleration",
    "strength",
    "byValue",
    "bySpeed",
    "braking",
    "border",
    "twistBySwing",
  ]),
  channels: new Set(["speed", "tolerance"]),
  couplings: new Set(["holds", "breaks", "force", "moment"]),
  sites: new Set(["material", "rolls", "turns", "holds", "load", "pull"]),
  ends: new Set(["bend", "cadence", "push", "hangs"]),
  carriers: new Set([
    "speed",
    "acceleration",
    "braking",
    "turn",
    "turnAcceleration",
    "roll",
    "power",
  ]),
  symmetries: new Set(["preferred"]),
  loose: new Set([
    "lag",
    "begin",
    "mass",
    "reach",
    "damping",
    "retardation",
    "friction",
    "yields",
    "breaks",
    "face",
    "pressure",
    "thread",
    "flat",
    "across",
    "over",
    "at",
    "panels",
    "guides",
    "drive",
    "sliding",
  ]),
  materials: new Set([
    "friction",
    "restitution",
    "compliance",
    "maximumCompression",
    "pressed",
    "damping",
    "rolling",
    "scraping",
    "pairs",
  ]),
  landmarks: new Set(["cover", "height"]),
};

/** Lists inside of the parts of a rig whose other entries keep their meaning without one. */
const LISTS: Readonly<Record<string, ReadonlySet<string>>> = {
  links: new Set(["channels", "contents", "rows", "solids", "sides"]),
  joints: new Set(["axes", "twistBySwing"]),
  shares: new Set(["parts"]),
  sites: new Set(["points"]),
  ends: new Set(["rows"]),
  carriers: new Set(["ends"]),
  symmetries: new Set(["preferred"]),
  loose: new Set(["carries", "fixed", "guides", "over", "panels", "points", "weaker"]),
  materials: new Set(["pairs"]),
  relations: new Set(["a", "b", "group", "volume"]),
  landmarks: new Set(["points"]),
  sounds: new Set(["values"]),
};

/** Fields whose nearest admitted number would say something else than nothing: no mass is not a mass of 0. */
const NOT_NEAREST: ReadonlySet<string | number> = new Set([
  "mass",
  "strength",
  "thread",
  "index",
]);

/**
 * List what can be done about a place of a rig that cannot be read, from what takes the least
 * away to what takes the most.
 *
 * Bounds in the wrong order are exchanged and a number goes to the nearest one that is
 * admitted. Else an optional field goes, a mass becomes unknown, a surface becomes a point and
 * a joint becomes rigid. At last the part goes.
 */
export function listRigRemedies(
  rig: object,
  finding: AutoMovieGeometryRigReadingOperations.IReadingFinding,
): readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[] {
  const { segments } = finding;
  const part: string = `${segments[0]}`;
  const found: AutoMovieGeometryRigReadingOperations.IReadingRemedy[] = [];
  const holders: unknown[] = [rig];
  segments.forEach((segment: string | number, index: number): void => {
    const holder: unknown = holders[index];
    const value: unknown = isRecord(holder) ? holder[segment] : undefined;
    const at: AutoMovieGeometryRigReadingOperations.ReadingPath = segments.slice(0, index + 1);
    holders.push(value);
    if (value === undefined) return;
    if (typeof segment === "number") {
      if (index === 1 || isLoneEntry(part, segments, index, holder))
        found.push({ at });
    } else if (OPTIONAL[part]?.has(segment)) found.push({ at });
    else if (part === "links" && segment === "mass" && index === 2)
      found.push({ at, to: null });
    else if (part === "joints" && segment === "motion")
      found.push({ at, to: { type: "axes", axes: [] }, note: "The joint is read as a rigid one." });
    else if (part === "sites" && segment === "surface")
      found.push({ at, to: { type: "point" }, note: "The site is read as a point." });
  });
  const nearest: AutoMovieGeometryRigReadingOperations.IReadingRemedy | null = segments.some(
    (segment): boolean => NOT_NEAREST.has(segment),
  )
    ? null
    : clampNumber(rig, finding);
  return [exchangeBounds(segments, holders[segments.length - 1]) ?? nearest ?? [], found.reverse()].flat();
}

/** Whether an entry can go alone. A group of joints or weighted points needs at least one. */
function isLoneEntry(
  part: string,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  index: number,
  list: unknown,
): boolean {
  if (part === "landmarks" && segments[index - 2] === "layers") return true;
  const name: string = `${segments[index - 1]}`;
  if (part === "loose" && (name === "joints" || name === "points"))
    return Array.isArray(list) && list.length > 1;
  return LISTS[part]?.has(name) === true && Array.isArray(list);
}

/** A range that ends before it begins, the right way round. */
function exchangeBounds(
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  range: unknown,
): AutoMovieGeometryRigReadingOperations.IReadingRemedy | null {
  if (segments[segments.length -
    1] !== "least" || isRecord(range) === false)
    return null;
  const { least, most } = range;
  return typeof least === "number" && typeof most === "number" && least > most
    ? { at: segments.slice(0, -1), to: { ...range, least: most, most: least } }
    : null;
}

function isRecord(
  value: unknown,
): value is Readonly<Record<string | number, unknown>> {
  return typeof value === "object" && value !== null;
}

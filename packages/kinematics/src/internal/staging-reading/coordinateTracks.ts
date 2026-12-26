import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieInstantNamed,
  IAutoMovieStaging,
  IAutoMovieStagingChoice,
  IAutoMovieStagingCycle,
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

import type { ICoordinateTrack } from "./ICoordinateTrack";
import { intervalTracks } from "./intervalTracks";
import { sampledKeys } from "./sampledKeys";

/** Bind each shared clock once, before ranking, unrolling or repairing its statements. */
export function coordinateTracks(staging: IAutoMovieStaging, report: Reading.IReadingReport): IAutoMovieStaging {
  const path: (string | number)[] = [];
  return visit(staging);

  function visit<T extends { readonly statements: readonly IAutoMovieStagingStatement[] }>(group: T): T {
    const statements: readonly IAutoMovieStagingStatement[] = changed(group.statements, expand);
    return statements === group.statements ? group : { ...group, statements };
  }

  function expand(node: IAutoMovieStagingStatement, index: number): IAutoMovieStagingStatement {
    if (node.type !== "group" && node.type !== "cycle" && node.type !== "choice") return node;
    path.push("statements", index);
    let result: IAutoMovieStagingStatement = node;
    if (node.type === "group") {
      const group: IAutoMovieStagingGroup = visit(node);
      if (group.tracks === undefined) result = group;
      else if (valid(group, group.tracks, report, [...path, "tracks"])) result = write(group, group.tracks);
      else {
        const { tracks: _, ...rest } = group;
        result = rest;
      }
    } else if (node.type === "cycle") {
      const members: IAutoMovieStagingCycle["members"] = changed(node.members, (one, i) => nested(one, "members", i));
      if (members !== node.members) result = { ...node, members };
    } else {
      const groups: IAutoMovieStagingChoice["groups"] = changed(node.groups, (one, i) => nested(one, "groups", i));
      if (groups !== node.groups) result = { ...node, groups };
    }
    path.length -= 2;
    return result;
  }

  function nested<T extends { readonly statements: readonly IAutoMovieStagingStatement[] }>(one: T, field: string, index: number): T {
    path.push(field, index);
    const bound: T = visit(one);
    path.length -= 2;
    return bound;
  }
}

/** Keep the original arrays and nodes on every branch with no tracks. */
function changed<T>(list: readonly T[], bind: (one: T, index: number) => T): readonly T[] {
  let copy: T[] | undefined;
  for (let index: number = 0; index < list.length; ++index) {
    const one: T = list[index]!;
    const bound: T = bind(one, index);
    if (one !== bound) (copy ??= list.slice())[index] = bound;
  }
  return copy ?? list;
}

/** A bad shared clock drops only its tracks and leaves the explicit statements readable. */
function valid(
  group: IAutoMovieStagingGroup,
  { into, source }: IAutoMovieStagingTracks,
  report: Reading.IReadingReport,
  path: Reading.ReadingPath,
): boolean {
  const before: number = report.errors.length;
  if (!group.statements.some((one) => one.type === "group" && one.id === into))
    Reading.addFinding(report, {
      kind: "reference", segments: [...path, "into"], value: into, expected: "A child group",
      reason: "The tracks have no group to hold them.", fix: "Name a child group of this statement.",
    });
  if (source.type === "samples") {
    Reading.checkRising(report, [...path, "source", "samples"], "second", source.samples.map((one) => one.second), 1);
    source.reads.forEach(({ rows }, index) => {
      Reading.checkRising(report, [...path, "source", "reads", index, "rows"], "number", rows.map((one) => one.number), 1);
    });
  } else {
    Reading.checkNumber(report, [...path, "source", "change"], source.change, { above: 0, unit: "s" });
    source.cues.forEach(({ begin, end, shape, share }, index) => {
      const at: Reading.ReadingPath = [...path, "source", "cues", index];
      Reading.checkNumber(report, [...at, "begin"], begin, { least: source.cues[index - 1]?.end ?? 0, unit: "s" });
      Reading.checkNumber(report, [...at, "end"], end, { least: begin, unit: "s" });
      Reading.checkNumber(report, [...at, "share"], share, { least: 0, most: 1 });
      if (!Object.hasOwn(source.shapes, shape))
        Reading.addFinding(report, {
          kind: "reference", segments: [...at, "shape"], value: shape, expected: "A named change",
          reason: "The interval names an unknown change.", fix: "Choose a name from shapes.",
        });
    });
  }
  return report.errors.length === before;
}

function write(
  { tracks: _, statements, ...group }: IAutoMovieStagingGroup,
  { body, from, end, into, prefix, source, rank, ramp }: IAutoMovieStagingTracks,
): IAutoMovieStagingGroup {
  const location: Pick<IAutoMovieStagingGroup, "location"> = group.location === undefined ? {} : { location: group.location };
  // The tracks run inside the child, but their clock belongs to the enclosing group.
  const begin: IAutoMovieInstantNamed = { type: "instant", id: `../${from}` };
  const lasts: number = source.type === "samples" ? source.samples.at(-1)!.second : source.cues.at(-1)!.end + source.change / 2;
  const tracks: readonly ICoordinateTrack[] = source.type === "samples"
    ? source.reads.map(({ rows, ...read }) => ({ ...read, keys: sampledKeys(source.samples, rows) }))
    : intervalTracks(source, lasts);
  const values: readonly IAutoMovieStagingStatement[] = tracks.map(({ of, axis, owned, keys }, index): IAutoMovieStagingStatement => {
    const id: string = prefix + index;
    const coordinate: Pick<ICoordinateTrack, "of" | "axis"> = axis === undefined ? { of } : { of, axis };
    return owned ? {
      type: "keys", id, ...location, body, ...(rank === undefined ? {} : { rank }),
      pace: { type: "keyed" },
      keys: keys.map(({ second, value }) => ({ at: { ...begin, offset: second }, values: [{ ...coordinate, value }] })),
    } : {
      type: "addition", id, ...location, ramp,
      during: { type: "interval", from: begin, to: { type: "instant", id: `../${end}` } },
      on: [{ type: "coordinate", coordinate: { body, ...coordinate }, factor: 1 }],
      law: { type: "keys", curve: { keys: keys.map(({ second, value }) => ({ at: { ...begin, offset: second }, value })) } },
    };
  });
  return {
    ...group,
    statements: statements.flatMap((one): readonly IAutoMovieStagingStatement[] =>
      one.type === "group" && one.id === into ? [
        { type: "instant", id: end, ...location, bounds: [{ after: { type: "instant", id: from }, least: lasts, most: lasts }] },
        { ...one, statements: [...one.statements, ...values] },
      ] : [one]),
  };
}

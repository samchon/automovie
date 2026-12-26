import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieStaging,
  IAutoMovieStagingChoice,
  IAutoMovieStagingCycle,
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { checkTracks } from "./checkTracks";
import { mapChanged } from "./mapChanged";
import { writeTracks } from "./writeTracks";

/** Bind each shared clock once, before ranking, unrolling or repairing its statements. */
export function coordinateTracks(staging: IAutoMovieStaging, report: Reading.IReadingReport): IAutoMovieStaging {
  const path: (string | number)[] = [];
  return visit(staging);

  function visit<T extends { readonly statements: readonly IAutoMovieStagingStatement[] }>(group: T): T {
    const statements: readonly IAutoMovieStagingStatement[] = mapChanged(group.statements, expand);
    return statements === group.statements ? group : { ...group, statements };
  }

  function expand(node: IAutoMovieStagingStatement, index: number): IAutoMovieStagingStatement {
    if (node.type !== "group" && node.type !== "cycle" && node.type !== "choice") return node;
    path.push("statements", index);
    let result: IAutoMovieStagingStatement = node;
    if (node.type === "group") {
      const group: IAutoMovieStagingGroup = visit(node);
      if (group.tracks === undefined) result = group;
      else if (checkTracks(group, group.tracks, report, [...path, "tracks"])) result = writeTracks(group, group.tracks);
      else {
        const { tracks: _, ...rest } = group;
        result = rest;
      }
    } else if (node.type === "cycle") {
      const members: IAutoMovieStagingCycle["members"] = mapChanged(node.members, (one, i) => nested(one, "members", i));
      if (members !== node.members) result = { ...node, members };
    } else {
      const groups: IAutoMovieStagingChoice["groups"] = mapChanged(node.groups, (one, i) => nested(one, "groups", i));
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

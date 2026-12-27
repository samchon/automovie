import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieStaging,
  IAutoMovieStagingChoice,
  IAutoMovieStagingCycle,
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { bindCouplings } from "./bindCouplings";
import { checkTracks } from "./checkTracks";
import { mapChanged } from "./mapChanged";
import { writeTracks } from "./writeTracks";

/** Bind group declarations once, before ranking, unrolling or repairing their statements. */
export function coordinateTracks(
  staging: IAutoMovieStaging,
  report: Reading.IReadingReport,
): IAutoMovieStaging {
  const path: (string | number)[] = [];
  return visit(staging);

  function visit<T extends { readonly statements: readonly IAutoMovieStagingStatement[] }>(
    group: T,
  ): T {
    const statements: readonly IAutoMovieStagingStatement[] = mapChanged(
      group.statements,
      expand,
    );
    return statements === group.statements ? group : { ...group, statements };
  }

  function expand(
    node: IAutoMovieStagingStatement,
    index: number,
  ): IAutoMovieStagingStatement {
    if (
      node.type !== "group" &&
      node.type !== "cycle" &&
      node.type !== "choice"
    )
      return node;
    path.push("statements", index);
    let result: IAutoMovieStagingStatement = node;
    if (node.type === "group") {
      const inside: IAutoMovieStagingGroup = visit(node);
      const group: IAutoMovieStagingGroup = inside.bindings === undefined
        ? inside
        : bindCouplings(inside, inside.bindings, report, [...path, "bindings"]);
      if (group.tracks === undefined) result = group;
      else if (checkTracks(group, group.tracks, report, [...path, "tracks"]))
        result = writeTracks(group, group.tracks);
      else {
        const { tracks: _, ...rest }: IAutoMovieStagingGroup = group;
        result = rest;
      }
    } else if (node.type === "cycle") {
      const members: IAutoMovieStagingCycle["members"] = mapChanged(
        node.members,
        (
          one: IAutoMovieStagingCycle["members"][number],
          i: number,
        ): IAutoMovieStagingCycle["members"][number] =>
          nested(one, "members", i),
      );
      if (members !== node.members) result = { ...node, members };
    } else {
      const groups: IAutoMovieStagingChoice["groups"] = mapChanged(
        node.groups,
        (
          one: IAutoMovieStagingChoice["groups"][number],
          i: number,
        ): IAutoMovieStagingChoice["groups"][number] =>
          nested(one, "groups", i),
      );
      if (groups !== node.groups) result = { ...node, groups };
    }
    path.length -= 2;
    return result;
  }

  function nested<T extends { readonly statements: readonly IAutoMovieStagingStatement[] }>(
    one: T,
    field: string,
    index: number,
  ): T {
    path.push(field, index);
    const bound: T = visit(one);
    path.length -= 2;
    return bound;
  }
}

import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieStaging,
  IAutoMovieStagingChoice,
  IAutoMovieStagingCycle,
  IAutoMovieStagingGroup,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { bindCouplings } from "./bindCouplings";
import { checkTracks } from "./checkTracks";
import { expandOscillation } from "./expandOscillation";
import { expandPhasePose } from "./expandPhasePose";
import { mapChanged } from "./mapChanged";
import { writeRun } from "./writeRun";
import { writeTracks } from "./writeTracks";

/** Bind group declarations once, before ranking, unrolling or repairing their statements. */
export function coordinateTracks(
  staging: IAutoMovieStaging,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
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
    list: "statements" | "before" | "after" = "statements",
  ): IAutoMovieStagingStatement {
    if (node.type === "keys" && node.oscillation !== undefined)
      return expandOscillation(node, report, [...path, list, index]);
    if (
      node.type !== "group" &&
      node.type !== "cycle" &&
      node.type !== "choice"
    )
      return node;
    path.push(list, index);
    let result: IAutoMovieStagingStatement = node;
    if (node.type === "group") {
      const visited: IAutoMovieStagingGroup = visit(node);
      const inside: IAutoMovieStagingGroup = visited.run === undefined
        ? visited
        : writeRun(visited, visited.run, report, [...path, "run"]);
      const phased: IAutoMovieStagingGroup = inside.phasePose === undefined
        ? inside
        : expandPhasePose(inside, inside.phasePose, report, [...path, "phasePose"]);
      const group: IAutoMovieStagingGroup = phased.bindings === undefined
        ? phased
        : bindCouplings(phased, phased.bindings, report, [...path, "bindings"]);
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
          member(one, i),
      );
      if (members !== node.members) result = { ...node, members };
    } else {
      const groups: IAutoMovieStagingChoice["groups"] = mapChanged(
        node.groups,
        (
          one: IAutoMovieStagingChoice["groups"][number],
          i: number,
        ): IAutoMovieStagingChoice["groups"][number] =>
          taken(one, i),
      );
      if (groups !== node.groups) result = { ...node, groups };
    }
    path.length -= 2;
    return result;
  }

  function taken(
    one: IAutoMovieStagingChoice["groups"][number],
    index: number,
  ): IAutoMovieStagingChoice["groups"][number] {
    path.push("groups", index);
    const bound: IAutoMovieStagingChoice["groups"][number] = visit(one);
    path.length -= 2;
    return bound;
  }

  /** Bind what repeats in a member of a cycle, and what it states beside its passes. */
  function member(
    one: IAutoMovieStagingCycle.IMember,
    index: number,
  ): IAutoMovieStagingCycle.IMember {
    path.push("members", index);
    let bound: IAutoMovieStagingCycle.IMember = visit(one);
    for (const field of ["before", "after"] as const) {
      const listed: readonly IAutoMovieStagingStatement[] | undefined = one[field];
      if (listed === undefined) continue;
      const inside: readonly IAutoMovieStagingStatement[] = mapChanged(
        listed,
        (node: IAutoMovieStagingStatement, place: number): IAutoMovieStagingStatement =>
          expand(node, place, field),
      );
      if (inside !== listed) bound = { ...bound, [field]: inside };
    }
    path.length -= 2;
    return bound;
  }
}

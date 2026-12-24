import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPolygonContactProfile } from "./IHumanPolygonContactProfile";
import type { IHumanPolygonContacts } from "./IHumanPolygonContacts";
import { humanFinding } from "./humanFinding";

/**
 * Expand the profile filter only over emitted parts. Shape runs name their
 * module before the first dot. A segment name is the fallback for a capsule.
 * MuJoCo da8449a engine_collision_driver.c:514-557 excludes a body, its
 * direct neighbour and declared pairs. Uncarried parts stay eligible.
 */
export function humanPolygonContacts(
  input: humanPolygonContacts.IInput,
): IAutoMovieResult<IHumanPolygonContacts, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const owners = new Map<string, string>();
  const groups = new Map<string, number[]>();
  const adjacent = new Map<string, Set<string>>();
  const errors: ReturnType<typeof humanFinding>[] = [];
  const requested = new Set(input.partIds);
  for (const [i, segment] of input.segments.entries()) {
    if (groups.has(segment.bone))
      errors.push(humanFinding("human.polygonContacts", "range", ["segments", i, "bone"],
        "a unique segment", "Repeated contact segment.", segment.bone));
    groups.set(segment.bone, []);
    adjacent.set(segment.bone, new Set([segment.bone]));
    for (const [j, id] of segment.shapes.entries()) {
      const dot = id.indexOf(".");
      const part = dot < 0 ? id : id.slice(0, dot);
      if (!requested.has(part)) continue;
      const known = owners.get(part);
      if (known !== undefined && known !== segment.bone)
        errors.push(humanFinding("human.polygonContacts", "range", ["segments", i, "shapes", j, "id"],
          "one carrier per polygon part", `Both ${known} and ${segment.bone} carry ${part}.`, id));
      owners.set(part, segment.bone);
    }
  }
  for (const [index, part] of input.partIds.entries()) {
    if (!part.trim() || !requested.delete(part))
      errors.push(humanFinding("human.polygonContacts", "range", ["partIds", index],
        "a unique nonblank part id", "Invalid polygon part.", part));
    groups.get(owners.get(part) ?? part)?.push(index);
  }
  for (const [a, b] of input.pairs) {
    if (!groups.has(a) || !groups.has(b))
      errors.push(humanFinding("human.polygonContacts", "range", ["profile"],
        "known contact segments", `Unknown segment in pair ${a}, ${b}.`));
    adjacent.get(a)?.add(b);
    adjacent.get(b)?.add(a);
  }
  if (errors.length) return { success: false, value: null, errors };
  const exclusions: [string, string][] = [];
  for (const [i, part] of input.partIds.entries()) {
    const neighbours = adjacent.get(owners.get(part) ?? part);
    if (!neighbours) continue;
    for (const name of neighbours)
      for (const j of groups.get(name)!)
        if (i < j) exclusions.push([part, input.partIds[j]!]);
  }
  return {
    success: true,
    value: {
      give: AutoMovieGeometryFilmToleranceOperations.FILM_SELF,
      exclusions,
    },
  };
}

export namespace humanPolygonContacts {
  export interface IInput {
    readonly partIds: readonly string[];
    readonly segments: readonly { bone: string; shapes: readonly string[] }[];
    readonly pairs: readonly (readonly [string, string])[];
  }

  /** A mass, material or unrelated inertial edit cannot change the filter. */
  export function input(
    profile: IHumanPolygonContactProfile,
    partIds: readonly string[],
  ): IInput {
    return {
      partIds,
      segments: profile.segments.map(({ bone, shapes }) => ({
        bone,
        shapes: shapes.map(({ id }) => id),
      })),
      pairs: [
        ...profile.joints.map(({ parent, child }) => [parent, child] as const),
        ...(profile.collisionExclusions ?? []).map(({ a, b }) => [a, b] as const),
      ],
    };
  }
}

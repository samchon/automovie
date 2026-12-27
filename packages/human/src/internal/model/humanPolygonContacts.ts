import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMANOID_SKIN_GIVE } from "../humanoid-surfaces/HUMANOID_SKIN_GIVE";
import type { IHumanPolygonContactProfile } from "./IHumanPolygonContactProfile";
import type { IHumanPolygonContacts } from "./IHumanPolygonContacts";
import { humanFinding } from "./humanFinding";
import { humanJointTurns } from "./humanJointTurns";
import { overlappingParts } from "./overlappingParts";
import { restingLinks } from "./restingLinks";

/**
 * Expand the profile filter only over emitted parts. Shape runs name their module before
 * the first dot. Mesh ids name entire emitted surfaces, including any dots.
 * A capsule has the name of its segment. As in MuJoCo, a body, its direct
 * neighbour and declared pairs are excluded. Uncarried parts stay eligible. The pairs
 * beside the neighbours are those that lie in each other anyway.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): which pairs are left
 * out
 */
export function humanPolygonContacts(
  input: humanPolygonContacts.IInput,
): IAutoMovieResult<IHumanPolygonContacts, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const owners = new Map<string, string>();
  const groups = new Map<string, number[]>();
  const adjacent = new Map<string, Set<string>>();
  const errors: ReturnType<typeof humanFinding>[] = [...input.errors ?? []];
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
    for (const [j, id] of (segment.meshes ?? []).entries()) {
      if (!requested.has(id)) continue;
      const known = owners.get(id);
      if (known !== undefined && known !== segment.bone)
        errors.push(humanFinding("human.polygonContacts", "range", ["segments", i, "meshes", j, "id"],
          "one carrier per polygon part", `Both ${known} and ${segment.bone} carry ${id}.`, id));
      owners.set(id, segment.bone);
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
      give: HUMANOID_SKIN_GIVE,
      exclusions,
    },
  };
}

export namespace humanPolygonContacts {
  export interface IInput {
    readonly errors?: readonly ReturnType<typeof humanFinding>[];
    readonly partIds: readonly string[];
    readonly segments: readonly { bone: string; shapes: readonly string[]; meshes?: readonly string[] }[];
    readonly pairs: readonly (readonly [string, string])[];
  }

  /** A mass, material or unrelated inertial edit cannot change the filter. */
  export function input(
    profile: IHumanPolygonContactProfile,
    partIds: readonly string[],
  ): IInput {
    const placed = restingLinks(profile);
    if (!placed.success)
      return { partIds, segments: [], pairs: [], errors: placed.errors };
    const parts = placed.value;
    return {
      partIds,
      segments: parts.map(({ bone, shapes, meshes }) => ({
        bone,
        shapes: shapes.map(({ id }) =>
          id.startsWith(`${bone}/`) ? id.slice(bone.length + 1) : id,
        ),
        ...(meshes.length && { meshes }),
      })),
      pairs: [
        ...parts.flatMap(({ bone, parent }) => parent === null ? [] : [[parent, bone] as const]),
        ...overlappingParts(parts, humanJointTurns).map(({ a, b }) => [a, b] as const),
      ],
    };
  }
}

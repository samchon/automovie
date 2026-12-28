import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieModelPlace,
  IAutoMovieTransform,
} from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { compose } from "../rigid-transforms/transform/compose";
import { facing } from "../rigid-transforms/transform/facing";
import { cross } from "../vectors/vector3";
import type { IModelMount } from "./IModelMount";

type MountBone = ({ bone: string } | { id: string }) & {
  parent: string | null;
  rest: IAutoMovieTransform;
};

/**
 * Prepare a reusable wearer frame resolver that indexes bones once and caches
 * resolved ancestor chains across attachment and solid placement queries.
 */
export function prepareMountFrame(
  bones: readonly MountBone[],
  sites: readonly IAutoMovieModelPlace[],
): (
  plan: Pick<IModelMount.IPlan, "id" | "target" | "frame">,
  surface?: IAutoMovieCompilerModelProvider.ISite,
) => IAutoMovieTransform {
  let byName: Map<string, { parent: string | null; rest: IAutoMovieTransform }> | undefined;
  const resolved: Map<string, IAutoMovieTransform> = new Map();

  return ({ id, target, frame }, surface): IAutoMovieTransform => {
    const local: IAutoMovieTransform = rigid(frame);
    if (target === "site" && !surface) {
      let match: IAutoMovieModelPlace | undefined;
      for (let i: number = 0; i < sites.length; ++i) {
        const site: IAutoMovieModelPlace = sites[i]!;
        if (site.id !== id) continue;
        if (match !== undefined)
          throw new RangeError(`Missing or ambiguous wearer site ${id}`);
        match = site;
      }
      if (match === undefined)
        throw new RangeError(`Missing or ambiguous wearer site ${id}`);
      return rigid(compose(rigid(match.frame), local));
    }
    if (byName === undefined) {
      byName = new Map();
      for (let i: number = 0; i < bones.length; ++i) {
        const row: MountBone = bones[i]!;
        const name: string = "bone" in row ? row.bone : row.id;
        if (byName.has(name))
          throw new RangeError(`Duplicate wearer joint ${name}`);
        byName.set(name, row);
      }
    }
    const base: IAutoMovieTransform = surface
      ? compose(
          facing(
            surface.point,
            surface.normal,
            cross(surface.normal, surface.forward),
          ),
          local,
        )
      : local;
    const worldBone: IAutoMovieTransform = boneWorld(surface?.bone ?? id);
    return rigid(compose(worldBone, base));
  };

  function boneWorld(start: string): IAutoMovieTransform {
    const cached: IAutoMovieTransform | undefined = resolved.get(start);
    if (cached !== undefined) return cached;
    const chain: { readonly name: string; readonly rest: IAutoMovieTransform }[] = [];
    const seen: Set<string> = new Set();
    let name: string | null = start;
    let anchor: IAutoMovieTransform | undefined;
    while (name !== null) {
      const known: IAutoMovieTransform | undefined = resolved.get(name);
      if (known !== undefined) {
        anchor = known;
        break;
      }
      if (seen.has(name))
        throw new RangeError(`Missing or cyclic wearer joint ${name}`);
      const row = byName!.get(name);
      if (!row) throw new RangeError(`Missing or cyclic wearer joint ${name}`);
      seen.add(name);
      chain.push({ name, rest: rigid(row.rest) });
      name = row.parent;
    }
    let current: IAutoMovieTransform | undefined = anchor;
    for (let i: number = chain.length - 1; i >= 0; --i) {
      const entry = chain[i]!;
      current = current ? rigid(compose(current, entry.rest)) : entry.rest;
      resolved.set(entry.name, current);
    }
    return current!;
  }
}

function rigid(value: IAutoMovieTransform): IAutoMovieTransform {
  // Composed bone chain translations can overflow to Infinity.
  if (
    Math.abs(value.translation.x) === Infinity ||
    Math.abs(value.translation.y) === Infinity ||
    Math.abs(value.translation.z) === Infinity ||
    Math.abs(value.rotation.x) === Infinity ||
    Math.abs(value.rotation.y) === Infinity ||
    Math.abs(value.rotation.z) === Infinity ||
    Math.abs(value.rotation.w) === Infinity
  )
    throw new RangeError("A rigid attachment needs finite coordinates");
  return admitRigidTransform(value);
}

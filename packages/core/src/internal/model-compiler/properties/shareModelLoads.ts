import type { IAutoMovieModelPhysics } from "@automovie/interface";

import type { IModelContext } from "../IModelContext";
import type { IModelLoad } from "./IModelLoad";
import { nameModelSolids } from "./nameModelSolids";

/**
 * Divide the shares stated for several parts together over those parts.
 *
 * Each group's weights are scaled to its share, as `mj_setTotalmass` of MuJoCo
 * `da8449a12f` (`src/engine/engine_support.c`) scales every mass to a stated
 * total.
 *
 * @returns The loads in their order, every part of a group with its own share.
 * @throws {Error} If a group names a part twice, one with a weight of its own or
 *   none that weighs anything.
 */
export function shareModelLoads(
  context: IModelContext,
  loads: readonly IModelLoad[],
  groups: readonly IAutoMovieModelPhysics.IShare[],
): readonly IModelLoad[] {
  if (groups.length === 0) return loads;
  const known: Map<string, IModelLoad> = new Map(
    loads.map((load: IModelLoad): [string, IModelLoad] => [load.id, load]),
  );
  const shares: Map<string, number> = new Map();
  for (const { parts, share } of groups) {
    if (!(share >= 0 && share < Infinity))
      throw new Error(`its share of ${share} is negative or not finite`);
    const names: ReadonlySet<string> = nameModelSolids(
      context,
      parts,
      "a share of its mass",
    );
    let weight: number = 0;
    for (const id of names) {
      const load: IModelLoad = known.get(id)!;
      if (shares.has(id) || load.share !== null || load.mass !== null)
        throw new Error(
          `"${id}" states a weight of its own beside the share of its group`,
        );
      shares.set(id, 0);
      weight += load.weight;
    }
    if (weight === 0 && share > 0)
      throw new Error(
        `no part of ${[...names].join(", ")} weighs anything to take a share of ${share}`,
      );
    if (weight > 0)
      for (const id of names)
        shares.set(id, share * (known.get(id)!.weight / weight));
  }
  return loads.map(
    (load: IModelLoad): IModelLoad => ({
      ...load,
      share: shares.get(load.id) ?? load.share,
    }),
  );
}

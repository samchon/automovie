import type { IAutoMovieModelPhysics } from "@automovie/interface";

import type { IModelContext } from "../IModelContext";
import type { IModelLoad } from "./IModelLoad";
import { nameModelSolids } from "./nameModelSolids";

/**
 * Divide the masses or shares stated for several parts together over those
 * parts.
 *
 * Each group's weights are scaled to what it states, as `mj_setTotalmass` of
 * MuJoCo `da8449a12f` (`src/engine/engine_support.c`) scales every mass to a
 * stated total.
 *
 * @returns The loads in their order, every part of a group with its own mass or
 *   share; a bar left out where its anchors meet is passed over.
 * @throws {Error} If a group states both or neither, or names a part twice, one
 *   with a weight of its own or none that weighs anything.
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
  const taken: Set<string> = new Set();
  for (const { parts, mass, share } of groups) {
    const amount: number | undefined = mass ?? share;
    if (amount === undefined || (mass !== undefined && share !== undefined))
      throw new Error("parts weighed together state one of mass and share");
    if (!(amount >= 0 && amount < Infinity))
      throw new Error(`a group's ${amount} is negative or not finite`);
    // A bar left out where its anchors meet takes nothing of its group.
    const names: ReadonlySet<string> = nameModelSolids(
      context,
      parts.filter((name: string): boolean => !context.left.has(name)),
      "a group of its mass",
    );
    let weight: number = 0;
    for (const id of names) {
      const load: IModelLoad = known.get(id)!;
      if (
        taken.has(id) ||
        load.share !== null ||
        load.mass !== null ||
        load.like !== null
      )
        throw new Error(
          `"${id}" states a weight of its own beside that of its group`,
        );
      taken.add(id);
      weight += load.weight;
    }
    if (weight === 0 && amount > 0)
      throw new Error(
        `no part of ${[...names].join(", ")} weighs anything to take ${amount} together`,
      );
    for (const id of names) {
      const load: IModelLoad = known.get(id)!;
      const part: number =
        weight === 0 ? 0 : amount * (load.weight / weight);
      known.set(
        id,
        mass === undefined ? { ...load, share: part } : { ...load, mass: part },
      );
    }
  }
  return loads.map(({ id }: IModelLoad): IModelLoad => known.get(id)!);
}

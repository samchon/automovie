import type { IArchetypeBuilderParts } from "../model-assembly/IArchetypeBuilderParts";
import { createArchetypeBuilderParts } from "../model-assembly/createArchetypeBuilderParts";
import type { IPlacedArchetypeSolid } from "../physical-properties/IPlacedArchetypeSolid";
import type { ICarPlanParts } from "./ICarPlanParts";

/** Preserve first-use material order and reject collisions across recipes. */
export function mergeCarParts(groups: readonly ICarPlanParts[]): ICarPlanParts {
  const inventory: IArchetypeBuilderParts = createArchetypeBuilderParts("car");
  const solids: IPlacedArchetypeSolid[] = [];
  const ids: Set<string> = new Set();
  for (const group of groups) {
    for (const part of group.parts) {
      if (ids.has(part.id))
        throw new Error(`car.parts: duplicate part "${part.id}"`);
      ids.add(part.id);
      inventory.parts.push(part);
    }
    solids.push(...group.solids);
    for (const [id, material] of group.materials)
      if (!inventory.materials.has(id)) inventory.materials.set(id, material);
    for (const [id, cell] of group.cells) inventory.cells.set(id, cell);
    Object.assign(inventory.density, group.density);
    Object.assign(inventory.shares, group.shares);
    Object.assign(inventory.surfaces, group.surfaces);
  }
  return { ...inventory, solids };
}

import type { IPlacedArchetypeSolid } from "../physical-properties/IPlacedArchetypeSolid";
import type { IResolvedArchetypeMasses } from "../physical-properties/IResolvedArchetypeMasses";
import { massArchetypeMassRecord } from "../physical-properties/massArchetypeMassRecord";
import { reducePlacedArchetypeSolids } from "../physical-properties/reducePlacedArchetypeSolids";
import type { ISedanParts } from "./ISedanParts";

/** Allocate fresh mass destinations while sharing only immutable placement data. */
export function resolveSedanMasses(inventory: ISedanParts, mass: number): IResolvedArchetypeMasses {
  massArchetypeMassRecord(mass);
  const entries: [string, number][] = [];
  const solids: IPlacedArchetypeSolid[] = inventory.solids.map((solid, index) => {
    const entry: [string, number] = [inventory.parts[index]!.id, 0];
    entries.push(entry);
    return { ...solid, entry };
  });
  return {
    properties: reducePlacedArchetypeSolids(mass, solids),
    masses: Object.fromEntries(entries),
  };
}

import type { IPlacedArchetypeSolid } from "../physical-properties/IPlacedArchetypeSolid";
import type { IResolvedArchetypeMasses } from "../physical-properties/IResolvedArchetypeMasses";
import { finishPlacedArchetypeMass } from "../physical-properties/finishPlacedArchetypeMass";
import { massArchetypeMassRecord } from "../physical-properties/massArchetypeMassRecord";
import type { ICarPlanOutputs } from "./ICarPlanOutputs";
import type { ICarPlanParts } from "./ICarPlanParts";

/** Allocate fresh mass destinations while sharing only immutable placement data. */
export function resolveCarMasses(
  inventory: ICarPlanParts,
  mass: number,
  normalization: ICarPlanOutputs["normalization"],
  centre: ICarPlanOutputs["centre"],
): IResolvedArchetypeMasses {
  massArchetypeMassRecord(mass);
  const entries: [string, number][] = [];
  const solids: IPlacedArchetypeSolid[] = inventory.solids.map((solid, index) => {
    const entry: [string, number] = [inventory.parts[index]!.id, 0];
    entries.push(entry);
    return { ...solid, entry };
  });
  return {
    properties: finishPlacedArchetypeMass(mass, solids, normalization, centre),
    masses: Object.fromEntries(entries),
  };
}

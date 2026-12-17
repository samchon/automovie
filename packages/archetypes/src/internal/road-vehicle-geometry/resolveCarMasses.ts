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
  axes: ICarPlanOutputs["axes"],
): IResolvedArchetypeMasses {
  massArchetypeMassRecord(mass);
  const entries: [string, number][] = inventory.parts.map(({ id }) => [id, 0]);
  return {
    properties: finishPlacedArchetypeMass(
      mass,
      inventory.solids,
      normalization,
      centre,
      entries,
      axes,
    ),
    masses: Object.fromEntries(entries),
  };
}

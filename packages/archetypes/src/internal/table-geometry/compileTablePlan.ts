import type { IArchetypePlan } from "../model-assembly/IArchetypePlan";
import { compileArchetypePlan } from "../model-assembly/compileArchetypePlan";
import type { IPlacedArchetypeSolid } from "../physical-properties/IPlacedArchetypeSolid";
import type { IResolvedArchetypeMasses } from "../physical-properties/IResolvedArchetypeMasses";
import { finishPlacedArchetypeMass } from "../physical-properties/finishPlacedArchetypeMass";
import { normalizationArchetypeMassArithmetic } from "../physical-properties/normalizationArchetypeMassArithmetic";
import { vectorMeanArchetypeMassArithmetic } from "../physical-properties/vectorMeanArchetypeMassArithmetic";
import type { ITableMassLayout } from "./ITableMassLayout";
import type { ITablePlanInputs } from "./ITablePlanInputs";
import type { ITablePlanOutputs } from "./ITablePlanOutputs";
import type { ITableTopFace } from "./ITableTopFace";
import { tableMassLayout } from "./tableMassLayout";

/** Compile the ordered solids of one selected support arm after face admission. */
export function compileTablePlan(
  solids: ITableTopFace["solids"],
): IArchetypePlan<ITablePlanInputs, ITablePlanOutputs> {
  const source: string = `table.parts[${solids.map((solid) => solid.part).join(",")}]`;
  return compileArchetypePlan<ITablePlanInputs, ITablePlanOutputs>([
    {
      id: "layout", source, unit: "m", frame: "model",
      inputs: ["height", "length", "depth", "slab", "solids"], dependencies: [],
      evaluate: tableMassLayout,
    },
    {
      id: "normalization", source: "table.weights", unit: "relative", frame: "scalar",
      inputs: [], dependencies: ["layout"],
      evaluate: (_, read) => normalizationArchetypeMassArithmetic(read("layout").weights),
    },
    {
      id: "centre", source: "table.centerOfMass", unit: "m", frame: "model",
      inputs: [], dependencies: ["layout"],
      evaluate: (_, read) => {
        const layout: ITableMassLayout = read("layout");
        return vectorMeanArchetypeMassArithmetic(layout.centres, layout.weights);
      },
    },
    {
      id: "resolved", source: "table.inertia", unit: "kg, kg m²", frame: "model",
      inputs: ["mass"], dependencies: ["layout", "normalization", "centre"],
      evaluate: ({ mass }, read): IResolvedArchetypeMasses => {
        const layout: ITableMassLayout = read("layout");
        const axes: IPlacedArchetypeSolid["axes"] = [
          { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
        ];
        const entries: [string, number][] = layout.names.map((id) => [id, 0]);
        const placed: IPlacedArchetypeSolid[] = layout.weights.map(
          (share: number, i: number): IPlacedArchetypeSolid => ({
            share, axes, entry: entries[i]!, centre: layout.centres[i]!, unit: layout.units[i]!,
          }),
        );
        const properties: IResolvedArchetypeMasses["properties"] =
          finishPlacedArchetypeMass(mass, placed, read("normalization"), read("centre"));
        return { properties, masses: Object.fromEntries(entries) };
      },
    },
  ]);
}

import type { IIntegral } from "./IIntegral";
import type { IPreparedVehicleRollGrid } from "./IPreparedVehicleRollGrid";
import type { IVehicleRollGridInput } from "./IVehicleRollGridInput";

export function prepareIntegrals(
  grid: IPreparedVehicleRollGrid,
  integrals: readonly IIntegral[],
  add: (state: IVehicleRollGridInput, weight: number) => void,
): void {
  for (const { nodes, half } of grid.pieces) {
    for (const integral of integrals) {
      integral.prefixes.push(integral.before);
      integral.last = 0;
    }
    for (const { state, weight } of nodes) add(state, weight);
    for (const integral of integrals) {
      integral.last *= half;
      integral.before += integral.last;
    }
  }
}

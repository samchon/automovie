import type { IQuadrature } from "../IQuadrature";
import type { IVehicleRollGridInput } from "../IVehicleRollGridInput";
import { excess } from "../excess";

export function integrate(
  { nodes, half }: IQuadrature,
  factor: (state: IVehicleRollGridInput) => number,
  signed: boolean,
): number {
  let total: number = 0;
  for (const { state, weight } of nodes)
    total += weight * excess(state, factor(state), signed);
  return total * half;
}

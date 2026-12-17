import type { IVehicleRollGridInput } from "./IVehicleRollGridInput";
import { sign } from "./sign";

export function excess(
  state: IVehicleRollGridInput,
  factor: number,
  signed: boolean,
): number {
  // Formed from k − 1, so a factor of exactly 1 adds exactly nothing.
  return factor === 1 ? 0 : sign(state, signed) * state.speed * (factor - 1);
}

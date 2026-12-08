import type { IVehicleRollGridInput } from "./IVehicleRollGridInput";

export function sign(state: IVehicleRollGridInput, signed: boolean): number {
  return signed && state.reverse ? -1 : 1;
}

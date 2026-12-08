import { prepareMonotoneInverse } from "../prepareMonotoneInverse";
import type { IIntegral } from "./IIntegral";
import type { IPreparedVehicleRoll } from "./IPreparedVehicleRoll";
import type { IPreparedVehicleRollDistance } from "./IPreparedVehicleRollDistance";
import type { IPreparedVehicleRollGrid } from "./IPreparedVehicleRollGrid";
import type { IVehicleRollGridInput } from "./IVehicleRollGridInput";
import { prepareReader } from "./prepareReader";

export function prepareDistance(
  grid: IPreparedVehicleRollGrid,
  factor: (state: IVehicleRollGridInput) => number,
  integral: IIntegral,
): IPreparedVehicleRollDistance {
  const { at, rate }: IPreparedVehicleRoll = prepareReader(
    grid,
    factor,
    false,
    integral,
  );
  return { at, rate, when: prepareMonotoneInverse(at, grid.start, grid.end) };
}

import type { AutoMovieCorePhysicalStanceBalance } from "../../physics/dynamics/AutoMovieCorePhysicalStanceBalance";
import { PHYSICAL_STANCE_BALANCE_DWELL } from "./PHYSICAL_STANCE_BALANCE_DWELL";

export function readyPhysicalStanceBalance(
  input: AutoMovieCorePhysicalStanceBalance.IReadyInput,
): boolean {
  return (
    (input.landing === undefined || input.landing >= 1) &&
    input.outside !== undefined &&
    input.seconds - input.outside >= PHYSICAL_STANCE_BALANCE_DWELL - 1e-9
  );
}

import type { AutoMovieCorePhysicalStanceBalance } from "../../physics/dynamics/AutoMovieCorePhysicalStanceBalance";
import { PHYSICAL_STANCE_BALANCE_RELEASE } from "./PHYSICAL_STANCE_BALANCE_RELEASE";

export function releasePhysicalStanceBalance(
  input: AutoMovieCorePhysicalStanceBalance.IReleaseInput,
): boolean {
  return input.bearing <= 0 &&
    input.load <= PHYSICAL_STANCE_BALANCE_RELEASE * input.weight;
}

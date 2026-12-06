import type { AutoMovieEnginePhysicalStanceBalance } from "../../physics/AutoMovieEnginePhysicalStanceBalance";
import { PHYSICAL_STANCE_BALANCE_RELEASE } from "./PHYSICAL_STANCE_BALANCE_RELEASE";

export function releasePhysicalStanceBalance(input: AutoMovieEnginePhysicalStanceBalance.IReleaseInput): boolean {
  return input.bearing <= 0 && input.load <= PHYSICAL_STANCE_BALANCE_RELEASE * input.weight;
}

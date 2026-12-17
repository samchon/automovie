import type { AutoMovieCorePhysicalStanceBalance } from "../../physics/dynamics/AutoMovieCorePhysicalStanceBalance";
import { PHYSICAL_STANCE_BALANCE_TOUCH } from "./PHYSICAL_STANCE_BALANCE_TOUCH";

export function touchdownPhysicalStanceBalance(
  input: AutoMovieCorePhysicalStanceBalance.ITouchdownInput,
): AutoMovieCorePhysicalStanceBalance.ITouchdownResult {
  if (
    !input.cleared ||
    !input.descending ||
    input.load <= PHYSICAL_STANCE_BALANCE_TOUCH * input.weight
  )
    return { landed: false };
  const since: number = input.since ?? input.seconds;
  return { since, landed: input.seconds - since >= input.dt - 1e-9 };
}

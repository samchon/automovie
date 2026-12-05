import type { IHumanArmExcess } from "../solver/IHumanArmExcess";
import { noteHumanArmExcessExact } from "../solver/noteHumanArmExcessExact";

/**
 * Note an exact reading's bound the same way.
 */
export function noteExact(
  into: IHumanArmExcess | undefined,
  at: number,
  short: number,
  gap: number,
): void {
  if (into !== undefined)
    into.values[at] = noteHumanArmExcessExact(into.values[at]!, short, gap);
}

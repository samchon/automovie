import type { IHumanArmExcess } from "../solver/IHumanArmExcess";
import { noteHumanArmExcess } from "../solver/noteHumanArmExcess";

/**
 * Note a bound a probe is settled by in a receiver's bucket, the receiver
 * absent when no one asks.
 */
export function note(
  into: IHumanArmExcess | undefined,
  at: number,
  value: number,
): void {
  if (into !== undefined)
    into.values[at] = noteHumanArmExcess(into.values[at]!, value);
}

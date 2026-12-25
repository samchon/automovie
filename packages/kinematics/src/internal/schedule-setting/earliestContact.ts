import type { ITimed } from "../leg-solving/ITimed";
import type { IAskedDuration } from "./IAskedDuration";
import type { IFreeContact } from "./IFreeContact";

/**
 * The first second at which the bounds let a contact come.
 *
 * @param asked The bounds that earlier rounds have found.
 */
export function earliestContact(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  { open }: Pick<IFreeContact, "open">,
  asked: readonly IAskedDuration[],
): number {
  return Math.max(
    ...[...staging.durations, ...asked.map(({ bound }) => bound)]
      .filter(({ to, least }) => to === open.moment && least !== -Infinity)
      .map(({ from, least }) => seconds[from]! + least),
  );
}

import type { ITimed } from "../leg-solving/ITimed";
import { basesUntil } from "../root-carrying/basesUntil";
import type { IStated } from "./IStated";
import { listKeys } from "./listKeys";
import { statedBy } from "./statedBy";

/**
 * Tell which freedoms a base states at a second or stated before it, and which coordinates have
 * run at a rate or been keyed until then.
 *
 * Each of them stays where it came to rest, so nothing pulls it back to the rest of its rig.
 */
export function statedUntil(
  { staging, schedule, rates }: Pick<ITimed, "staging" | "schedule" | "rates">,
  second: number,
): IStated {
  const { seconds } = schedule;
  const based: IStated = statedBy(
    staging,
    basesUntil(staging, seconds, second),
  );
  const keyed: Set<string> = new Set();
  for (const one of staging.statements) {
    if (one.statement.type !== "keys") continue;
    for (const { moment, use } of listKeys(one)) {
      const at: number = seconds[moment]!;
      if (Number.isNaN(at) || !(at < second)) continue;
      for (const coordinate of use.coordinates)
        keyed.add(`${use.body}/${coordinate}`);
    }
  }
  return (body, freedom) =>
    based(body, freedom) ||
    (freedom !== "root" && keyed.has(`${body}/${freedom}`)) ||
    rates.some(
      (one) =>
        one.body === body &&
        one.coordinate === freedom &&
        one.interval.start < second,
    );
}

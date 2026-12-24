import type { IStated } from "./IStated";
import type { ITimed } from "./ITimed";
import { basesUntil } from "./basesUntil";
import { statedBy } from "./statedBy";

/**
 * Tell which freedoms a base states at a second or stated before it, and which coordinates have
 * run at a rate until then.
 *
 * Each of them stays where it came to rest, so nothing pulls it back to the rest of its rig.
 */
export function statedUntil(
  { staging, schedule, rates }: Pick<ITimed, "staging" | "schedule" | "rates">,
  second: number,
): IStated {
  const based: IStated = statedBy(
    staging,
    basesUntil(staging, schedule.seconds, second),
  );
  return (body, freedom) =>
    based(body, freedom) ||
      rates.some((one) => one.body === body && one.coordinate === freedom && one.interval.start < second);
}

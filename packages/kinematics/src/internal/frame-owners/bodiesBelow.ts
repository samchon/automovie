import type { ITimed } from "../leg-solving/ITimed";
import { waysOfRoot } from "../way-playing/waysOfRoot";
import { bodiesRead } from "./bodiesRead";
import { holderLink } from "./holderLink";

/** Numbers of the bodies that lead the root of one at any second: those that hold it, and those beside which its ways are stated. */
export function bodiesBelow(
  timed: Pick<ITimed, "staging" | "holders" | "ways">,
  body: number,
): ReadonlySet<number> {
  const { staging, holders } = timed;
  const bearers: readonly number[] = holders.flatMap(
    (held): readonly number[] =>
      held.body === body && held.holder !== -1
        ? [holderLink(staging, body, held.holder)?.body ?? -1]
        : [],
  );
  const beside: readonly number[] = waysOfRoot(timed, body).flatMap(({ way }) =>
    bodiesRead(staging, way.in),
  );
  return new Set(
    [...bearers, ...beside].filter((one) => one !== -1 && one !== body),
  );
}

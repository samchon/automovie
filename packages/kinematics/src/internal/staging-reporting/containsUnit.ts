import type { IAutoMovieResolvedSet } from "@automovie/interface";

import type { ISolidUnit } from "./ISolidUnit";

/** Named links and solids restrict the original bodies. A carried body joins as a whole. */
export function containsUnit(
  set: IAutoMovieResolvedSet,
  bodies: ReadonlySet<number>,
  { body, link, numbers }: ISolidUnit,
): boolean {
  const own: IAutoMovieResolvedSet.IPart | undefined = set.parts.find(
    (part: IAutoMovieResolvedSet.IPart): boolean => part.body === body,
  );
  return own
    ? own.links.includes(link) ||
        numbers.every((number: number): boolean => own.solids.includes(number))
    : bodies.has(body);
}

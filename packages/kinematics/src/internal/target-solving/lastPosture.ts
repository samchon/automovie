import type { IAutoMovieResolvedPart } from "@automovie/interface";

import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";

/**
 * Where each coordinate that begins at its rest was solved last.
 *
 * No hold carries this posture on, so nothing departs from it. It only tells a chain that is
 * straight at its rest to which side it was bent.
 *
 * @param begins Tells which coordinates begin elsewhere than at their rest.
 * @param added What was added to a coordinate at a second, which its solved value contains.
 */
export function lastPosture(
  second: number,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
  begins: (body: number, coordinate: number) => boolean,
  known: readonly ISolvedKnot[],
  added: (body: number, coordinate: number, second: number) => number,
): ReadonlyMap<number, ReadonlyMap<number, number>> {
  const before: readonly ISolvedKnot[] = known
    .filter((knot) => knot.second < second)
    .sort((a, b) => b.second - a.second);
  const result: Map<number, ReadonlyMap<number, number>> = new Map();
  if (before.length === 0) return result;
  for (const { body, coordinates } of open) {
    const own: Map<number, number> = new Map();
    for (const coordinate of coordinates) {
      if (begins(body, coordinate)) continue;
      const knot: ISolvedKnot | undefined = before.find(({ asked }) =>
        asked.some(({ unknowns }) => unknowns.some((one) => one.body === body && one.coordinates.includes(coordinate))));
      const value: number | undefined = knot?.pose.bodies.find(
        (one) => one.body === body,
      )?.values[coordinate];
      if (value !== undefined)
        own.set(coordinate, value - added(body, coordinate, knot!.second));
    }
    if (own.size > 0) result.set(body, own);
  }
  return result;
}

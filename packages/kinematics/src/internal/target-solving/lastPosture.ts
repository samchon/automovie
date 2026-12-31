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
  const result: Map<number, Map<number, number>> = new Map();
  if (known.length === 0 || open.length === 0) return result;

  // Collect only coordinates that start at rest into per-body pending sets so a single reverse pass
  // over prior knots fills every needed coordinate on its most recent solve and exits early.
  const pending: Map<number, Set<number>> = new Map();
  let remaining: number = 0;
  for (const { body, coordinates } of open) {
    for (const coordinate of coordinates) {
      if (begins(body, coordinate)) continue;
      let own: Set<number> | undefined = pending.get(body);
      if (own === undefined) {
        own = new Set();
        pending.set(body, own);
      }
      if (!own.has(coordinate)) {
        own.add(coordinate);
        ++remaining;
      }
    }
  }
  if (remaining === 0) return result;

  const before: ISolvedKnot[] = [];
  for (let i: number = 0; i < known.length; ++i) {
    const knot: ISolvedKnot = known[i]!;
    if (knot.second < second) before.push(knot);
  }
  if (before.length === 0) return result;
  before.sort((a, b) => b.second - a.second);

  for (let i: number = 0; i < before.length && remaining > 0; ++i) {
    const knot: ISolvedKnot = before[i]!;
    const asked: readonly IAutoMovieResolvedPart[] = knot.asked;
    let bodyValues: Map<number, Float64Array | null> | undefined;
    for (let p: number = 0; p < asked.length && remaining > 0; ++p) {
      const unknowns: readonly IAutoMovieResolvedPart.IUnknown[] = asked[p]!.unknowns;
      for (let u: number = 0; u < unknowns.length && remaining > 0; ++u) {
        const unknown: IAutoMovieResolvedPart.IUnknown = unknowns[u]!;
        const needed: Set<number> | undefined = pending.get(unknown.body);
        if (needed === undefined || needed.size === 0) continue;
        const coords: Int32Array = unknown.coordinates;
        let values: Float64Array | null | undefined;
        for (let c: number = 0; c < coords.length; ++c) {
          const coordinate: number = coords[c]!;
          if (!needed.has(coordinate)) continue;
          if (values === undefined) {
            bodyValues ??= new Map();
            if (bodyValues.has(unknown.body)) {
              values = bodyValues.get(unknown.body)!;
            } else {
              const found = knot.pose.bodies.find((one) => one.body === unknown.body);
              values = found?.values ?? null;
              bodyValues.set(unknown.body, values);
            }
          }
          needed.delete(coordinate);
          --remaining;
          if (values !== null) {
            const value: number | undefined = values[coordinate];
            if (value !== undefined) {
              let own: Map<number, number> | undefined = result.get(unknown.body);
              if (own === undefined) {
                own = new Map();
                result.set(unknown.body, own);
              }
              own.set(coordinate, value - added(unknown.body, coordinate, knot.second));
            }
          }
          if (needed.size === 0) break;
        }
      }
    }
  }
  return result;
}

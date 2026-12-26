import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Places of the sketches along a tube, as far apart as the skin allows. The last
 * one lies on the end.
 *
 * @param step Two sketches lie this far apart at most, in millimetres.
 */
export function placeHumanSketches(
  { reach, at }: Pick<IHumanLimbTube, "reach" | "at">, turns: readonly number[], step: number,
  [from, to]: readonly [number, number] = [reach.from, reach.to],
): number[] {
  const places: number[] = [from];
  let last: AutoMovieVector3Tuple[] = turns.map((turn) => at(from, turn));
  let previous: AutoMovieVector3Tuple[] = last;
  let before: number = from;
  for (let i: number = 1; before < to; ++i) {
    const place: number = Math.min(to, from + i * SEARCH);
    const row: AutoMovieVector3Tuple[] = turns.map((turn) => at(place, turn));
    if (row.some((point, k) => V.norm(V.sub(point, last[k]!)) >= step)) {
      // The place before this one was near enough. A single step may be too long by itself.
      const next: number = before > places.at(-1)! ? before : place;
      places.push(next);
      last = next === place ? row : previous;
    }
    previous = row;
    before = place;
  }
  if (places.at(-1)! < to) places.push(to);
  return places;
}

/** Places at which the distance to the next sketch is looked for, in bones. */
const SEARCH: number = 0.01;

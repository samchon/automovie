import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Places of the sketches along a tube, as far apart as the skin allows. The last
 * one lies on the end.
 *
 * @param keep Receives the original points of each selected row before any join or dive.
 * @param initial The preceding interval already sampled this common endpoint.
 * @param step Two sketches lie this far apart at most, in millimetres.
 */
export function placeHumanSketches(
  { reach, at }: Pick<IHumanLimbTube, "reach" | "at">, turns: readonly number[], step: number,
  [from, to]: readonly [number, number] = [reach.from, reach.to],
  keep?: (place: number, points: AutoMovieVector3Tuple[]) => void, initial?: AutoMovieVector3Tuple[],
): number[] {
  const places: number[] = [from];
  let last: AutoMovieVector3Tuple[] = initial ??
    turns.map((turn) => at(from, turn));
  keep?.(from, last);
  let previous: AutoMovieVector3Tuple[] = last;
  let before: number = from;
  for (let i: number = 1; before < to; ++i) {
    // The end takes the place of a step that comes near it. Two sketches in one place have no direction between them, and the skin tears.
    const reached: number = from + i * SEARCH;
    const place: number = to - reached < SEARCH / 2 ? to : reached;
    const row: AutoMovieVector3Tuple[] = turns.map((turn) => at(place, turn));
    if (row.some((point, k) => V.norm(V.sub(point, last[k]!)) >= step)) {
      // The place before this one was near enough. A single step may be too long by itself.
      const next: number = before > places.at(-1)! ? before : place;
      places.push(next);
      last = next === place ? row : previous;
      keep?.(next, last);
    }
    previous = row;
    before = place;
  }
  if (places.at(-1)! < to) {
    places.push(to);
    keep?.(to, previous);
  }
  return places;
}

/** Places at which the distance to the next sketch is looked for, in bones. */
const SEARCH: number = 0.01;

export namespace placeHumanSketches {
  /** Keep a row on each ordered tape. A chord across a local maximum would cut it short, and one across a hollow lengthen it. */
  export function across(
    tube: Pick<IHumanLimbTube, "reach" | "at">, turns: readonly number[], step: number,
    [from, to]: readonly [number, number], tapes: readonly number[], keep: (
      place: number,
      row: AutoMovieVector3Tuple[],
    ) => void,
  ): number[] {
    const ends = [...tapes.filter((place) => place > from && place < to), to];
    const places = [from];
    let last: AutoMovieVector3Tuple[] | undefined;
    for (const end of ends) {
      const start = places.at(-1)!;
      if (end === start) continue;
      const part = placeHumanSketches(
        tube,
        turns,
        step,
        [start, end],
        (place, row) => {
          if (row !== last) keep(place, row);
          last = row;
        },
        last,
      );
      places.push(...part.slice(1));
    }
    return places;
  }
}

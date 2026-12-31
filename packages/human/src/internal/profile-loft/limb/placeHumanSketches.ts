import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Places of the sketches along a tube, as far apart as the skin allows. The last
 * one lies on the end.
 *
 * @param keep Receives the original points of each selected row before any join or dive.
 * @param initial The preceding interval already sampled this common endpoint.
 * @param stride Predict the next row only on smooth spans where a chord that reaches the step
 *   stays at least that long until the span ends. Split at sharp extrema with `across`.
 *   For arbitrary samples keep the ordered search.
 * @param inspect Receives each skipped station in order when striding, so the neck can still test its posterior curvature.
 * @param step Two sketches lie this far apart at most, in millimetres.
 */
export function placeHumanSketches(
  { reach, at }: Pick<IHumanLimbTube, "reach" | "at">, turns: readonly number[], step: number,
  [from, to]: readonly [number, number] = [reach.from, reach.to],
  keep?: (place: number, points: AutoMovieVector3Tuple[]) => void, initial?: AutoMovieVector3Tuple[],
  stride: boolean = false,
  inspect?: (place: number, point: (column: number) => AutoMovieVector3Tuple) => void,
): number[] {
  const places: number[] = [from];
  let last: AutoMovieVector3Tuple[] = initial ??
    turns.map((turn) => at(from, turn));
  keep?.(from, last);
  if (stride && to > from) {
    const whole = Math.floor((to - from) / SEARCH);
    // Match the last half step of the ordered search below, including ties.
    const count = whole > 0 && to - (from + whole * SEARCH) < SEARCH / 2 ? whole : whole + 1;
    const placeAt = (index: number): number => index === count ? to : from + index * SEARCH;
    const stepSq = step * step;
    const n = turns.length;
    const rows = new Map<number, AutoMovieVector3Tuple[]>();
    const rowAt = (index: number): AutoMovieVector3Tuple[] => {
      let row = rows.get(index);
      if (!row) rows.set(index, row = new Array<AutoMovieVector3Tuple>(n));
      return row;
    };
    const distance = (row: AutoMovieVector3Tuple[], place: number, k: number): number => {
      row[k] ??= at(place, turns[k]!);
      const p = row[k];
      const q = last[k]!;
      const x = p[0] - q[0];
      const y = p[1] - q[1];
      const z = p[2] - q[2];
      return x * x + y * y + z * z;
    };
    // Near a joint or tip the longest chord often stays on the same
    // bearing for several rows. Use just that chord to predict a stop.
    // Walk back until all bearings fit, keeping every probed point.
    let witness = 0;
    let cur = 0;
    let spanGuess = 0;
    while (cur < count) {
      let trial = Math.min(count, cur + spanGuess + 1);
      // A tape, a cap or an overlong grid step interrupts the previous
      // chord. Inspect the next station in full before extrapolating.
      let adjacent = false;
      if (spanGuess === 0) {
        const first = rowAt(trial);
        let longest = 0;
        for (let k = 0; k < n; ++k) {
          const d = distance(first, placeAt(trial), k);
          if (d > longest) {
            longest = d;
            witness = k;
          }
        }
        adjacent = longest >= stepSq;
      }
      while (!adjacent && trial < count && n > 0) {
        const square = distance(rowAt(trial), placeAt(trial), witness);
        if (square >= stepSq) break;
        const ratio = Math.min(2, step / Math.sqrt(square));
        const advance = Math.ceil((trial - cur) * (ratio - 1));
        trial = Math.min(count, trial + Math.max(1, Math.min(8, advance)));
      }
      if (!adjacent && trial < count) --trial;
      for (; ; --trial) {
        const place = placeAt(trial);
        const row = rowAt(trial);
        const first = witness;
        let longest = 0;
        for (let j = 0; j < n; ++j) {
          const k = j === 0 ? first : j <= first ? j - 1 : j;
          const square = distance(row, place, k);
          if (square > longest) {
            longest = square;
            witness = k;
          }
          if (longest >= stepSq && trial > cur + 1) break;
        }
        // A single search step can be longer than the requested chord.
        if (longest >= stepSq && trial > cur + 1) continue;
        if (inspect) for (let i = cur + 1; i < trial; ++i) {
          const skipped = placeAt(i);
          const partial = rows.get(i);
          inspect(skipped, (column) => partial?.[column] ?? at(skipped, turns[column]!));
        }
        places.push(place);
        last = row;
        keep?.(place, row);
        spanGuess = longest >= stepSq ? 0 : trial - cur;
        cur = trial;
        break;
      }
    }
    return places;
  }
  let previous: AutoMovieVector3Tuple[] = last;
  let before: number = from;
  for (let i: number = 1; before < to; ++i) {
    // The end takes the place of a step that comes near it. Two sketches in one place have no direction between them, and the skin tears.
    const reached: number = from + i * SEARCH;
    const place: number = to - reached < SEARCH / 2 ? to : reached;
    const row: AutoMovieVector3Tuple[] = turns.map((turn) => at(place, turn));
    // Selecting the previous station changes the chord's origin. Check this
    // same row again from there before advancing past a one-station peak.
    while (row.some((point, k) => {
      const origin = last[k]!;
      const x = point[0] - origin[0];
      const y = point[1] - origin[1];
      const z = point[2] - origin[2];
      return Math.sqrt(x * x + y * y + z * z) >= step;
    })) {
      // The place before this one was near enough. A single step may be too long by itself.
      const next: number = before > places.at(-1)! ? before : place;
      places.push(next);
      last = next === place ? row : previous;
      keep?.(next, last);
      if (next === place) break;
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
  /**
   * Keep a row on each ordered tape. A chord across a local maximum would
   * cut it short, and one across a hollow lengthen it.
   *
   * @param stride Predict only between tapes that separate the extrema.
   *   A numeric limit ends prediction at the last intact section.
   */
  export function across(
    tube: Pick<IHumanLimbTube, "reach" | "at" | "mound">, turns: readonly number[], step: number,
    [from, to]: readonly [number, number], tapes: readonly number[], keep?: (
      place: number,
      row: AutoMovieVector3Tuple[],
    ) => void,
    stride: boolean | number = false,
  ): number[] {
    const ends = [...tapes.filter((place) => place > from && place < to), to];
    const places = [from];
    let last: AutoMovieVector3Tuple[] | undefined;
    const { band, crest } = tube.reach;
    const { mound } = tube;
    for (const end of ends) {
      const start = places.at(-1)!;
      if (end === start) continue;
      // A ray can change its supporting skin anywhere inside a
      // contact span. An overhanging fold can cross a chord limit
      // twice. Search these intervals in order even when the free
      // shaft on either side admits a predicted stride.
      const touches = (span: { readonly from: number; readonly to: number } | undefined): boolean =>
        !!span && start < Math.max(span.from, span.to) && end > Math.min(span.from, span.to);
      const returning: boolean = !!mound && mound.height > 0 && start < mound.place && end > mound.place - mound.fold;
      const predict: boolean = typeof stride === "number" ? end <= stride : stride;
      const part = placeHumanSketches(
        tube,
        turns,
        step,
        [start, end],
        (place, row) => {
          if (row !== last) keep?.(place, row);
          last = row;
        },
        last,
        predict && !returning && !touches(band) && !touches(crest),
      );
      places.push(...part.slice(1));
    }
    return places;
  }
}

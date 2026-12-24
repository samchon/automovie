import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedLoose,
} from "@automovie/interface";

import { endLoose } from "./endLoose";
import { placeLoose } from "./placeLoose";

/**
 * Let the stored states of one loose part follow each other over the time of its body.
 *
 * Of two states at one time the one that begins first counts, and the later block goes on at
 * its next step. Where none is stored the points stay as they were last, and before the
 * first block in their shape at rest on the root of the body.
 *
 * @param rest Places of the points at rest, three numbers for each.
 * @param own The blocks of the part, by their begin.
 */
export function mendLoose(
  part: number,
  rest: ArrayLike<number>,
  own: readonly IAutoMovieStagedLoose[],
  exists: readonly IAutoMovieMotionInterval[],
): readonly IAutoMovieStagedLoose[] {
  return exists.flatMap(({ start, end }): readonly IAutoMovieStagedLoose[] => {
    const mended: IAutoMovieStagedLoose[] = [];
    let reached: number = start;
    const stay = (until: number): void => {
      const before: IAutoMovieStagedLoose | undefined = mended.at(-1);
      // In the axes of its own link a block needs the frame of none.
      const places: Float32Array = before ? placeLoose({ ...before, link: -1 }, reached, "left", new Float64Array(0), null).places : Float32Array.from(rest);
      mended.push({
        part, interval: { start: reached, end: until }, points: places.length / 3, link: before?.link ?? 0, places,
        // One stored state has no next one, so any length serves.
        step: until > reached ? until - reached : 1, speeds: new Float32Array(places.length), error: 0, depth: null,
      });
      reached = until;
    };
    for (const block of own) {
      const { interval, step, points, places, speeds } = block;
      const skipped: number = Math.max(0, Math.ceil((reached - interval.start) / step));
      const first: number = skipped ? interval.start + skipped * step : interval.start;
      const last: number = Math.min(interval.end, end);
      const counts: boolean = start < end ? first < last && 3 * points * skipped < places.length : !mended.length && interval.start === start;
      if (!counts) continue;
      if (first > reached) stay(first);
      const later: IAutoMovieStagedLoose = skipped
        ? { ...block, interval: { start: first, end: interval.end }, places: places.slice(3 * points * skipped), speeds: speeds.slice(3 * points * skipped) }
        : block;
      mended.push(interval.end > end ? endLoose(later, end) : later);
      reached = last;
    }
    if (!mended.length || reached < end) stay(end);
    return mended;
  });
}

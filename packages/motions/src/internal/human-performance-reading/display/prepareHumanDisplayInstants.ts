import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

/**
 * A display reader that reads every consumer frame instant once, before
 * playback, and plays those instants from the prepared rows.
 *
 * The consumer's frame instants, such as its frame rate, film span and shutter
 * offsets, are a fixed input known before playback. Each distinct instant is
 * read once in time order, and the reader at that exact second returns its row
 * by a binary search over the prepared instants. Any other second, `-0` beside
 * a prepared `0` included, reads live, and so does an instant whose live read
 * throws, so its refusal surfaces at playback as before. ozz-animation
 * separates the prepared track from the playback read the same way (744eb9d,
 * `include/ozz/animation/runtime/sampling_job.h`, MIT), as do the time samples
 * of OpenUSD's `UsdSkelAnimation`.
 *
 * Parameter read: The live display reader of the same demand.
 * Parameter instants: The film seconds the consumer will read.
 * Returns: The reader, its contacts unchanged.
 */
export function prepareHumanDisplayInstants(
  read: IAutoMovieMotionHumanPerformance.IDisplayReader,
  instants: readonly number[],
): IAutoMovieMotionHumanPerformance.IDisplayReader {
  const sorted: readonly number[] = [...instants].sort(
    (a: number, b: number): number => a - b,
  );
  const times: readonly number[] = sorted.filter(
    (time: number, index: number): boolean =>
      index === 0 || !Object.is(time, sorted[index - 1]),
  );
  const rows: readonly (IAutoMovieMotionHumanPerformance.IDisplayBatch | undefined)[] =
    times.map(
      (
        time: number,
      ): IAutoMovieMotionHumanPerformance.IDisplayBatch | undefined => {
        try {
          return read(time);
        } catch {
          return undefined;
        }
      },
    );
  const at: (time: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
      times.length,
      (index: number): number => times[index]!,
    );
  return Object.assign(
    (requestedTime: number): IAutoMovieMotionHumanPerformance.IDisplayBatch => {
      const index: number = at(requestedTime);
      const row: IAutoMovieMotionHumanPerformance.IDisplayBatch | undefined =
        index < times.length && Object.is(times[index], requestedTime)
          ? rows[index]
          : undefined;
      return row ?? read(requestedTime);
    },
    { contacts: read.contacts },
  );
}

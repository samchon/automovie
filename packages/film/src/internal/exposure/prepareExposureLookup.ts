import type {
  IAutoMovieCompilerFilm,
  IAutoMoviePictureExposure,
} from "@automovie/interface";

/** Far below a frame, far above the rounding of a second. */
export const EXPOSURE_SAME_SECOND: number = 1e-6;

/**
 * Prepare a sorted frame index and subject maps for one exposure check so
 * repeated sample lookups find the first matching frame within
 * {@link EXPOSURE_SAME_SECOND} in `O(log F)` instead of scanning every frame
 * and every subject per sample.
 */
export function prepareExposureLookup(
  exposure: NonNullable<IAutoMovieCompilerFilm.ICheck["exposure"]>,
): (second: number, target: string) => IAutoMoviePictureExposure | undefined {
  const indexed: {
    readonly second: number;
    readonly order: number;
    readonly subjects: ReadonlyMap<string, IAutoMoviePictureExposure>;
  }[] = exposure.frames.map((frame, order) => {
    const subjects: Map<string, IAutoMoviePictureExposure> = new Map();
    for (const entry of frame.subjects)
      if (!subjects.has(entry.subject)) subjects.set(entry.subject, entry);
    return { second: frame.second, order, subjects };
  });
  indexed.sort((a, b): number =>
    a.second !== b.second ? a.second - b.second : a.order - b.order,
  );
  const count: number = indexed.length;
  return (
    second: number,
    target: string,
  ): IAutoMoviePictureExposure | undefined => {
    if (count === 0) return undefined;
    const minSecond: number = second - EXPOSURE_SAME_SECOND;
    const maxSecond: number = second + EXPOSURE_SAME_SECOND;
    let lo: number = 0;
    let hi: number = count;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (indexed[mid]!.second < minSecond) lo = mid + 1;
      else hi = mid;
    }
    let best: (typeof indexed)[number] | undefined;
    for (let i: number = lo; i < count; ++i) {
      const entry = indexed[i]!;
      if (entry.second > maxSecond) break;
      if (best === undefined || entry.order < best.order) best = entry;
    }
    return best?.subjects.get(target);
  };
}

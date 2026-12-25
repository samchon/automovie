import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Choose the second at which a file hides one mesh and shows the next. The producer
 * recorded nothing between its last sample with the old connections and its first with the
 * new ones, so every second of that gap is as true as another. A file stores a jump as a
 * binary32 number of its clip and needs it exactly, so the coarsest binary fraction in the
 * gap is taken.
 *
 * @param after Last second of the old connections, excluded.
 * @param until First second of the new ones, included.
 * @param starts First second of each clip that holds the switch.
 * @returns The second, or null when the gap holds none that every clip can store.
 */
export function placeSurfaceSwitch(
  after: number,
  until: number,
  starts: readonly number[],
): number | null {
  const origin: number = starts[0] ?? 0;
  // The step of a binary32 number near the gap is the finest that can be stored.
  for (
    let step: number = AutoMovieGeometryMath.pow(
      2,
      Math.ceil(AutoMovieGeometryMath.log(until - after) / Math.LN2 + 1),
    );
    step >= (until - origin) * AutoMovieGeometryMath.pow(2, -24);
    step /= 2
  ) {
    const second: number =
      origin + Math.floor((until - origin) / step) * step;
    if (
      second > after &&
      second <= until &&
      starts.every(
        (start: number): boolean =>
          Math.fround(second - start) === second - start,
      )
    )
      return second;
  }
  return null;
}

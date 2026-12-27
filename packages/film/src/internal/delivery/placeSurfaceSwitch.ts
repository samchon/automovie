import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Choose the second at which a surface with other connections takes over from the one
 * before. Nothing was sampled between the two, so every second of that gap is as true as
 * another. A stepped key must be exact as a binary32 number of its clip, so the coarsest
 * binary fraction in the gap that every clip can store is taken.
 *
 * @param after Last second of the prior topology, excluded.
 * @param until First second of the new topology, included.
 * @param starts First second of each clip that carries the switch.
 * @returns The switch second, or `null` when no binary32-exact value fits.
 */
export function placeSurfaceSwitch(
  after: number,
  until: number,
  starts: readonly number[],
): number | null {
  const origin: number = starts[0] ?? 0;
  // The binary32 ulp near the gap is the finest step any clip can store.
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

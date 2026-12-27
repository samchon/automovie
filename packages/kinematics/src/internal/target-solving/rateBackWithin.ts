import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Tell the greatest rate at which a cubic may turn back at the end of its way without passing a border ahead.
 *
 * One that sets off at rest, goes the way `w` in the time `T` and ends with the rate `v` back goes out to
 * `4 (3 w + s)^3 / (27 (2 w + s)^2)` with `s = v T`. That grows with `v` from `w` on. It is
 * at least `4 (3 w + s) / 27`, which gives the interval of the root.
 *
 * @param way Way toward the border, at least 0.
 * @param room What is left to the border behind the way.
 */
export function rateBackWithin(
  way: number,
  room: number,
  seconds: number,
): number {
  if (room <= 0) return 0;
  const reach: number = way + room;
  if (reach === Infinity) return Infinity;
  const most: number = (27 * reach) / 4;
  if (way === 0) return most / seconds;
  const [w, r] = [way / most, reach / most];
  const back: number = AutoMovieGeometryMath.polynomialUnitRoots([
    108 * w * w * (w - r), 108 * w * (w - r), 36 * w - 27 * r, 4,
  ]).at(-1) ?? 0;
  return (back * most) / seconds;
}

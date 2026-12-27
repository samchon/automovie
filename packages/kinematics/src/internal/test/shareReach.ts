import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";

/**
 * Turn two equal bars that hang on each other so that their tip comes as far ahead as it is wanted, with the least sum
 * of the squares of both turns.
 *
 * The tip is `l (sin a + sin (a + b))` ahead, with the lift `a` from upright and the bend `b`. For each lift this leaves one
 * bend behind the upright of the second bar. Along these poses the sum is least where the change of the lift is to that
 * of the bend as `cos a + cos (a + b)` is to `cos (a + b)`, and a halved span finds that lift.
 *
 * @param length Of each bar.
 * @param ahead Of the tip, less than both bars.
 * @param from Lift at the begin, degrees.
 * @param bent Bend at the begin, degrees.
 */
export function shareReach(length: number, ahead: number, from: number, bent: number): { readonly lift: number; readonly bend: number } {
  const { sin, cos, asin } = AutoMovieGeometryMath;
  const { DEG2RAD } = AutoMovieGeometryQuaternion;
  const bendAt = (lift: number): number => (Math.PI - asin(ahead / length - sin(lift * DEG2RAD))) / DEG2RAD - lift;
  const isBefore = (lift: number): boolean => {
    const bend: number = bendAt(lift);
    const both: number = cos((lift + bend) * DEG2RAD);
    return (lift - from) * both - (bend - bent) * (cos(lift * DEG2RAD) + both) > 0;
  };
  // The first bar brings at least what the second one lacks when it lies level.
  let [least, most]: [number, number] = [asin(ahead / length - 1) / DEG2RAD, 90];
  for (let halved: number = 0; halved < 40; ++halved) {
    const middle: number = (least + most) / 2;
    if (isBefore(middle)) least = middle;
    else most = middle;
  }
  return { lift: least, bend: bendAt(least) };
}

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/**
 * Prepare the spherical distance, degrees, from a unit direction to a rectangle of
 * latitudes and longitudes on the unit sphere: the directions `d(f, a) = (-sin
 * a, cos a sin f, cos a cos f)` with the middle angle `a` inside one interval
 * and the outer angle `f` inside another, which is the set a joint with two
 * free angles in a box carries one fixed axis to.
 *
 * Inside the rectangle's longitudes the distance is the middle angle's excess
 * past its interval. Outside them the nearest point lies on one of the two
 * bounding meridians, where the direction's cosine with the meridian point of
 * middle angle `a` is `-x sin a + c cos a`, `c = y sin e + z cos e` for the
 * meridian at outer angle `e`, greatest at the middle angle nearest `atan2(-x,
 * c)`.
 * Parameter middle: The middle angle's interval, degrees within a quarter turn
 * either way.
 * Parameter outer: The outer angle's interval, degrees; null when every outer angle
 * is inside.
 * Returns: A reader of the distance, degrees, zero inside the rectangle, of a
 * direction by its component on the pole axis, the one the middle angle's sine
 * is the negative of, and its components on the axes the outer angle's sine and
 * cosine multiply.
 */
export function prepareSphericalBoxMiss(
  middle: readonly [number, number],
  outer: readonly [number, number] | null,
): (x: number, y: number, z: number) => number {
  const DEG2RAD: number = AutoMovieEngineQuaternion.DEG2RAD;
  const [lowest, highest]: readonly [number, number] = middle;
  const bandOf: (x: number) => number = (x: number): number => {
    const abduction: number = Math.asin(clampUnit(-x)) / DEG2RAD;
    return Math.max(0, lowest - abduction, abduction - highest);
  };
  if (outer === null) return bandOf;
  const start: number = outer[0];
  const width: number = outer[1] - outer[0];
  const lowestSine: number = Math.sin(lowest * DEG2RAD);
  const lowestCosine: number = Math.cos(lowest * DEG2RAD);
  const highestSine: number = Math.sin(highest * DEG2RAD);
  const highestCosine: number = Math.cos(highest * DEG2RAD);
  const meridians: readonly IMeridian[] = outer.map(
    (end: number): IMeridian => ({
      sine: Math.sin(end * DEG2RAD),
      cosine: Math.cos(end * DEG2RAD),
    }),
  );
  return (x: number, y: number, z: number): number => {
    const turned: number =
      (((Math.atan2(y, z) / DEG2RAD - start) % 360) + 360) % 360;
    if (turned <= width) return bandOf(x);
    let least: number = Infinity;
    for (const meridian of meridians) {
      const c: number = y * meridian.sine + z * meridian.cosine;
      const peak: number = Math.atan2(-x, c) / DEG2RAD;
      let cosine: number = Math.max(
        -x * lowestSine + c * lowestCosine,
        -x * highestSine + c * highestCosine,
      );
      if (peak >= lowest && peak <= highest)
        cosine = Math.max(cosine, Math.hypot(x, c));
      least = Math.min(least, Math.acos(clampUnit(cosine)) / DEG2RAD);
    }
    return least;
  };
}

/**
 * One bounding meridian's outer angle.
 */
interface IMeridian {
  sine: number;
  cosine: number;
}

/**
 * A value within the unit interval either way.
 */
function clampUnit(value: number): number {
  return Math.max(-1, Math.min(1, value));
}

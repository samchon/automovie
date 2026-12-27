import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

/**
 * Run the size of a limb from station to station, and straight on beyond both ends.
 *
 * A station is where a person is measured, and a waist or a hip is measured at the least or the
 * greatest section. So the line turns at no other place than at a station: it is level at one that is
 * less or greater than both its neighbours, and between two it stays between their sizes. Everywhere
 * else it is the natural spline, which bends least of all lines and spreads a turn over the whole way.
 *
 * @param places Places of the stations, upwards, at least two on each side of a corner.
 * @param corner The station at which two forms meet at an angle, as the breastbone and the throat do. One line ends there
 *   and another begins. At the first station only the other one is left.
 * @param lean A station and the slope with which the line passes it instead, for a size that carries more on it than the line.
 * @param shoulder The shoulder separates the measured trunk from the narrowing neck. Its tangent belongs to both spans.
 * @reference Hyman (1983), "Accurate monotonicity preserving cubic interpolation", SIAM J Sci Stat Comput 4:645-654.
 */
export function lineHumanStations(
  places: readonly number[], sizes: readonly number[], corner?: number, lean?: readonly [station: number, slope: number],
  shoulder?: number,
): (place: number) => number {
  if (corner) {
    const before: (place: number) => number = lineHumanStations(
      places.slice(0, corner + 1),
      sizes.slice(0, corner + 1),
      undefined,
      lean,
    );
    const after: (place: number) => number =
      lineHumanStations(
        places.slice(corner),
        sizes.slice(corner),
        undefined,
        lean && [lean[0] - corner, lean[1]],
      );
    return (place: number): number => (place < places[corner]!
      ? before(place)
      : after(place));
  }
  const last: number = places.length - 1;
  const rises: number[] = places.slice(1).map(
    (place, i) => (sizes[i + 1]! - sizes[i]!) / (place - places[i]!),
  );
  // A natural spline transmits a change through every knot, even across a
  // maximum whose tangent Hyman later sets to zero. Solve the two spans
  // separately and use the shoulder's upper tangent on both sides, subject
  // to the same two adjacent secants as at every other station.
  const split: number = shoulder !== undefined && shoulder > 0 && shoulder < last
    ? shoulder
    : last;
  const lower: IAutoMovieNaturalCubicSpline = split === last
    ? AutoMovieGeometryNaturalSpline.create(places, sizes)
    : AutoMovieGeometryNaturalSpline.create(
        places.slice(0, split + 1),
        sizes.slice(0, split + 1),
      );
  const upper: IAutoMovieNaturalCubicSpline = split === last
    ? lower
    : AutoMovieGeometryNaturalSpline.create(
        places.slice(split),
        sizes.slice(split),
      );
  const slopes: number[] = places.map((place, i) => {
    if (lean?.[0] === i) return lean[1];
    const [below, above]: [number, number] = [
      rises[Math.max(0, i - 1)]!,
      rises[Math.min(last - 1, i)]!,
    ];
    if (below * above <= 0) return 0;
    const steepest: number = STEEPEST * Math.min(Math.abs(below), Math.abs(above));
    const spline: IAutoMovieNaturalCubicSpline = i < split ? lower : upper;
    const slope: number = Math.min(
      steepest,
      Math.max(
        0,
        AutoMovieGeometryNaturalSpline.derivative(spline, place)[0] * Math.sign(above),
      ),
    );
    return slope * Math.sign(above);
  });
  return (place: number): number => {
    if (place <= places[0]!)
      return sizes[0]! +
      (place -
      places[0]!) * rises[0]!;
    if (place >= places[last]!)
      return sizes[last]! +
      (place -
      places[last]!) * rises[last -
      1]!;
    let from: number = 0;
    while (places[from + 1]! < place) ++from;
    const way: number = places[from + 1]! - places[from]!;
    const [near, far]: [number, number] = [
      (place - places[from]!) / way,
      (places[from + 1]! - place) / way,
    ];
    return sizes[from]! * far * far * (1 +
      2 * near) + sizes[from +
      1]! * near * near * (1 +
      2 * far)
      + near * far * way * (slopes[from]! * far - slopes[from + 1]! * near);
  };
}

/** A cubic whose slope at a station is at most this many times the lesser slope beside it stays between its stations. */
const STEEPEST: number = 3;

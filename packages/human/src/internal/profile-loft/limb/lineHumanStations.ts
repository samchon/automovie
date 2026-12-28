import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import type { IHumanLimbForm } from "./IHumanLimbForm";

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
 * @param acromion The side station where the upper ridge leaves the arm, on a line without a corner.
 * @reference Hyman (1983), "Accurate monotonicity preserving cubic interpolation", SIAM J Sci Stat Comput 4:645-654.
 */
export function lineHumanStations(
  places: readonly number[], sizes: readonly number[], corner?: number, lean?: readonly [station: number, slope: number],
  shoulder?: number, acromion?: number,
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
  // The upper shoulder follows a parabola. Its initial and final slopes
  // average to the secant. A level tangent at the tip would carry the
  // full width too far uphill if imposed on the entire first interval.
  const departure: number = acromion !== undefined && acromion > 0 && acromion < last &&
    slopes[acromion] === 0 && rises[acromion]! < 0
    ? Math.min(0, 2 * rises[acromion]! - slopes[acromion + 1]!)
    : 0;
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
    const value: number = sizes[from]! * far * far * (1 + 2 * near) + sizes[from + 1]! * near * near * (1 + 2 * far)
      + near * far * way * (slopes[from]! * far - slopes[from + 1]! * near);
    if (from !== acromion || departure === 0) return value;
    // Replace the left Hermite tangent, cancelling it over the tip alone.
    // The correction and its derivative vanish at the end of the tip.
    const tip: number = Math.max(0, 1 - near / TIP);
    return value + departure * way * near * (far * far - tip * tip);
  };
}

/** A cubic whose slope at a station is at most this many times the lesser slope beside it stays between its stations. */
const STEEPEST: number = 3;

/**
 * ESTIMATE: round the outer eighth of the first shoulder span. The
 * displacement from the parabola is at most 4/27 of this fraction times
 * the initial slope and span, under 4% of the interval's change in width.
 */
const TIP: number = 1 / 8;

export namespace lineHumanStations {
  /** Only the acromion prescribes a breadth without a depth or a section. */
  export function isAcromion(station: IHumanLimbForm.IStation): boolean {
    return station.alone === "side" && station.beside !== undefined;
  }
}

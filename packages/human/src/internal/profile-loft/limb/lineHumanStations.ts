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
 * The acromion and knee mark joints rather than extrema. The width can grow past the acromion under the arm,
 * and the hollow between kneecap and calf can lie beyond the knee tape.
 *
 * @param places Places of the stations, upwards, at least two on each side of a corner.
 * @param corner The station at which two forms meet at an angle, as the breastbone and the throat do. One line ends there
 *   and another begins. At the first station only the other one is left.
 * @param lean A station and the slope with which the line passes it instead, for a size that carries more on it than the line.
 * @param shoulder The shoulder separates the measured trunk from the narrowing neck. Its tangent belongs to both spans.
 * @param acromion The side station where the upper ridge leaves the arm, on a line without a corner.
 * @param through A measured joint where a falling width can continue into a hollow in the next span.
 * @reference Hyman (1983), "Accurate monotonicity preserving cubic interpolation", SIAM J Sci Stat Comput 4:645-654.
 */
export function lineHumanStations(
  places: readonly number[], sizes: readonly number[], corner?: number, lean?: readonly [station: number, slope: number],
  shoulder?: number, acromion?: number, through?: number,
): (place: number) => number {
  if (corner) {
    const before: (place: number) => number = lineHumanStations(
      places.slice(0, corner + 1),
      sizes.slice(0, corner + 1),
      undefined,
      lean,
      undefined,
      undefined,
      through,
    );
    const after: (place: number) => number =
      lineHumanStations(
        places.slice(corner),
        sizes.slice(corner),
        undefined,
        lean && [lean[0] - corner, lean[1]],
        undefined,
        undefined,
        through === undefined ? undefined : through - corner,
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
    const spline: IAutoMovieNaturalCubicSpline = i < split ? lower : upper;
    // Keep the incoming span monotone. The next span can descend
    // farther before turning up to the calf, but never turn early.
    if (i === through && below < 0 && above > 0) {
      // A Hermite tangent moves the curve by up to 4/27 times its
      // span times the slope. Limit the hollow on a long calf span
      // to the displacement the thigh span would have allowed.
      const span = Math.min(1, (place - places[i - 1]!) / (places[i + 1]! - place));
      const natural = AutoMovieGeometryNaturalSpline.derivative(spline, place)[0];
      // Also keep the first control point within one calf rise
      // of the knee. A vanishing rise then gives a level tangent.
      return Math.max(-STEEPEST * above, span * Math.max(STEEPEST * below, Math.min(0, natural)));
    }
    if (below * above <= 0) return 0;
    const steepest: number = STEEPEST * Math.min(Math.abs(below), Math.abs(above));
    const slope: number = Math.min(
      steepest,
      Math.max(
        0,
        AutoMovieGeometryNaturalSpline.derivative(spline, place)[0] * Math.sign(above),
      ),
    );
    return slope * Math.sign(above);
  });
  // The upper ridge is a parabola, so the mean of its end slopes
  // is the secant. Continue its starting tangent through the joint
  // into the deltoid instead of flattening it at the last width.
  const departure: number = acromion !== undefined && acromion > 0 && acromion < last &&
    slopes[acromion] === 0 && rises[acromion]! < 0
    ? Math.min(0, 2 * rises[acromion]! - slopes[acromion + 1]!)
    : 0;
  // ESTIMATE. Fade that continuation out under the arm over at most
  // a quarter of the upper span. Never reach past the preceding knot.
  const under = departure && acromion !== undefined
    ? Math.min(places[acromion]! - places[acromion - 1]!, (places[acromion + 1]! - places[acromion]!) / 4)
    : 0;
  const firstPlace: number = places[0]!;
  const lastPlace: number = places[last]!;
  // A ring asks for one section at many bearings. Keep its span and
  // bisect only on a miss. Each knot closes the span on its left.
  let from: number = 0;
  let low: number = firstPlace;
  let high: number = places[1]!;
  return (place: number): number => {
    if (place <= firstPlace) return sizes[0]! + (place - firstPlace) * rises[0]!;
    if (place >= lastPlace) return sizes[last]! + (place - lastPlace) * rises[last - 1]!;
    if (place <= low || place > high) {
      let left: number = place > high ? from + 1 : 0;
      let right: number = place > high ? last : from;
      while (right - left > 1) {
        const mid: number = Math.floor((left + right) / 2);
        if (places[mid]! < place) left = mid;
        else right = mid;
      }
      from = left;
      low = places[left]!;
      high = places[right]!;
    }
    const way: number = high - low;
    const near: number = (place - low) / way;
    const far: number = (high - place) / way;
    if (from === acromion && departure !== 0) {
      // ESTIMATE. Release the tangent into the upper parabola over
      // half the span. Use the sum of both end slopes (twice the
      // secant), so the round scales with the whole fall even when
      // the next station still narrows. Its extra 2t²(1-2t)² peaks
      // at 1/32 and vanishes with its derivative at both ends.
      // The derivative of the corrected square is
      // 2t[1 + 2(1-2t)(1-4t)], whose bracket stays at least 3/4.
      const tip = Math.max(0, 1 - 2 * near);
      const square = near * near * (1 + 2 * tip * tip);
      return sizes[from]! + (sizes[from + 1]! - sizes[from]!) * square + departure * way * near * far;
    }
    const value = sizes[from]! * far * far * (1 + 2 * near) + sizes[from + 1]! * near * near * (1 + 2 * far)
      + near * far * way * (slopes[from]! * far - slopes[from + 1]! * near);
    if (from + 1 !== acromion || high - place >= under) return value;
    // The buried side leaves the old line tangentially and reaches
    // the measured point with the slope of the ridge.
    const t = 1 - (high - place) / under;
    return value - (high - place) * departure * t * t * (3 - 2 * t);
  };
}

/** A cubic whose slope at a station is at most this many times the lesser slope beside it stays between its stations. */
const STEEPEST: number = 3;

export namespace lineHumanStations {
  /** Only the acromion prescribes a breadth without a depth or a section. */
  export function isAcromion(station: IHumanLimbForm.IStation): boolean {
    return station.alone === "side" && station.beside !== undefined;
  }
}

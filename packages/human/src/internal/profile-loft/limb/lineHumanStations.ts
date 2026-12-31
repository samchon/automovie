import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanStationSpan } from "./IHumanStationSpan";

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
 * @param shared Last interior span read by another coordinate of the same skin.
 * @reference Hyman (1983), "Accurate monotonicity preserving cubic interpolation", SIAM J Sci Stat Comput 4:645-654.
 */
export function lineHumanStations(
  places: readonly number[], sizes: readonly number[], corner?: number, lean?: readonly [station: number, slope: number],
  shoulder?: number, acromion?: number, through?: number, shared?: IHumanStationSpan,
): (place: number) => number {
  const constant: number = sizes[0]!;
  if (lean === undefined) {
    let flat: boolean = true;
    for (let i: number = 1; i < sizes.length; ++i) {
      if (sizes[i] !== constant) {
        flat = false;
        break;
      }
    }
    if (flat) return () => constant;
  }
  if (corner) {
    const before: (place: number) => number = lineHumanStations(
      places.slice(0, corner + 1),
      sizes.slice(0, corner + 1),
      undefined,
      lean,
      undefined,
      undefined,
      through,
      shared,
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
        shared,
      );
    return (place: number): number => (place < places[corner]!
      ? before(place)
      : after(place));
  }
  const last: number = places.length - 1;
  // At an interior knot the Hermite weights are exactly zero and one.
  // Certify finite arithmetic while forming the secants. With these
  // bounds a secant is below 2^107 and diagonal dominance bounds the
  // spline curvatures by 2^164. Outside them keep the full expression,
  // including any non-finite result of the solve.
  let bounded = Math.abs(constant) <= Number.MAX_SAFE_INTEGER &&
    Math.abs(lean?.[1] ?? 0) <= Number.MAX_SAFE_INTEGER;
  const rises: number[] = places.slice(1).map((place, i) => {
    const way = place - places[i]!;
    const size = sizes[i + 1]!;
    bounded &&= way >= Number.EPSILON && way <= Number.MAX_SAFE_INTEGER && Math.abs(size) <= Number.MAX_SAFE_INTEGER;
    return (size - sizes[i]!) / way;
  });
  // A natural spline transmits a change through every knot, even across a
  // maximum whose tangent Hyman later sets to zero. Solve the two spans
  // separately and use the shoulder's upper tangent on both sides, subject
  // to the same two adjacent secants as at every other station.
  const split: number = shoulder !== undefined && shoulder > 0 && shoulder < last
    ? shoulder
    : last;
  // A fit can ask for just one span. Only a tangent not prescribed by
  // a measurement or an extremum needs a solve. Keep every knot in
  // that solve, including remote knots beyond a zero tangent.
  let lower: IAutoMovieNaturalCubicSpline | undefined;
  let upper: IAutoMovieNaturalCubicSpline | undefined;
  const slopes: number[] = [];
  const tangent = (i: number): number => {
    if (lean?.[0] === i) return lean[1];
    const below = rises[Math.max(0, i - 1)]!;
    const above = rises[Math.min(last - 1, i)]!;
    const knee = i === through && below < 0 && above > 0;
    if (!knee && below * above <= 0) return 0;
    const place = places[i]!;
    let spline: IAutoMovieNaturalCubicSpline;
    if (split === last || i < split) {
      lower ??= split === last
        ? AutoMovieGeometryNaturalSpline.create(places, sizes)
        : AutoMovieGeometryNaturalSpline.create(places.slice(0, split + 1), sizes.slice(0, split + 1));
      spline = lower;
    } else {
      upper ??= AutoMovieGeometryNaturalSpline.create(places.slice(split), sizes.slice(split));
      spline = upper;
    }
    const natural = AutoMovieGeometryNaturalSpline.derivative(spline, place)[0];
    // Keep the incoming span monotone. The next span can descend
    // farther before turning up to the calf, but never turn early.
    if (knee) {
      // A Hermite tangent moves the curve by up to 4/27 times its
      // span times the slope. Limit the hollow on a long calf span
      // to the displacement the thigh span would have allowed.
      const span = Math.min(1, (place - places[i - 1]!) / (places[i + 1]! - place));
      // Also keep the first control point within one calf rise
      // of the knee. A vanishing rise then gives a level tangent.
      return Math.max(-STEEPEST * above, span * Math.max(STEEPEST * below, Math.min(0, natural)));
    }
    const steepest = STEEPEST * Math.min(Math.abs(below), Math.abs(above));
    return Math.min(steepest, Math.max(0, natural * Math.sign(above))) * Math.sign(above);
  };
  const slopeAt = (i: number): number => {
    slopes[i] ??= tangent(i);
    return slopes[i];
  };
  // The upper ridge is a parabola, so the mean of its end slopes
  // is the secant. Continue its starting tangent through the joint
  // into the deltoid instead of flattening it at the last width.
  const departure: number = acromion !== undefined && acromion > 0 && acromion < last &&
    rises[acromion]! < 0 && slopeAt(acromion) === 0
    ? Math.min(0, 2 * rises[acromion]! - slopeAt(acromion + 1))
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
    let way: number;
    let near: number;
    let far: number;
    // Another coordinate of the same section may have located this
    // span. A missing station or a split at the neck can shift its
    // index, so check both knots before using its fractions.
    if (shared && Object.is(shared.place, place) && shared.from < last &&
      (shared.from === from
        ? Object.is(low, shared.low) && Object.is(high, shared.high)
        : Object.is(places[shared.from], shared.low) && Object.is(places[shared.from + 1], shared.high))) {
      ({ from, low, high, way, near, far } = shared);
    } else {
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
      way = high - low;
      near = (place - low) / way;
      far = (high - place) / way;
      if (shared) {
        shared.place = place;
        shared.from = from;
        shared.low = low;
        shared.high = high;
        shared.way = way;
        shared.near = near;
        shared.far = far;
      }
    }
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
    // The upper shoulder has its own polynomial above. A zero size
    // still needs both tangents to reproduce the sign of the result.
    if (bounded && place === high) {
      const size = sizes[from + 1]!;
      if (size !== 0) return size;
    }
    const value = sizes[from]! * far * far * (1 + 2 * near) + sizes[from + 1]! * near * near * (1 + 2 * far)
      + near * far * way * (slopeAt(from) * far - slopeAt(from + 1) * near);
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

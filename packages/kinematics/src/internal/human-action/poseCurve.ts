import {
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryMath as Math3,
  type AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";

// glTF CUBICSPLINE tangents, three.js 7817146 examples/jsm/loaders/GLTFLoader.js:2181-2261.
// Bound the derivative by its quadratic Bernstein controls. TinySpline bb3b02cd,
// src/tinyspline.c:2053-2067, uses degree times the first differences over the knot interval.
export function poseCurve(keys: readonly IKey[], rest?: Sampling.IMinimumJerk) {
  const tangents = rest ? [] : keys.map(({ stop, velocity }, i) => {
    const a = keys[i - 1];
    const b = keys[i + 1];
    return velocity ?? (!a || !b || stop ? 0 : (b.value - a.value) / (b.second - a.second));
  });
  let speed = 0;
  let extent = Math.abs(keys[0]!.value);
  const pieces = keys.slice(1).map((b, i) => {
    const a = keys[i]!;
    const span = b.second - a.second;
    if (rest) {
      // The normalized rest-to-rest profile is monotone and peaks in
      // speed at the midpoint (Flash and Hogan, 1985, J. Neurosci. 5:1688).
      const delta: number = b.value - a.value;
      const rate: number = delta / span;
      speed = Math.max(speed, Math.abs(rate) * rest.rate(0.5));
      extent = Math.max(extent, Math.abs(b.value));
      return (second: number) => {
        const u: number = (second - a.second) / span;
        return { value: second === b.second ? b.value : a.value + delta * rest.share(u),
          rate: rate * rest.rate(u) };
      };
    }
    const leaving = a.after !== undefined ? a.after : tangents[i]!;
    const arriving = tangents[i + 1]!;
    extent = Math.max(extent, Math.abs(a.value), Math.abs(b.value),
      Math.abs(a.value + leaving * span / 3), Math.abs(b.value - arriving * span / 3));
    const middle = 3 * (b.value - a.value) / span - leaving - arriving;
    speed = Math.max(speed, Math.abs(leaving), Math.abs(arriving), Math.abs(middle));
    const value = Math3.prepareCubicHermiteValue(a.value, leaving, b.value, arriving, span);
    return (second: number) => {
      const u = (second - a.second) / span;
      const [, h10, h01, h11] = Interpolation.cubicHermiteBasis(u, 1);
      return { value: second === a.second ? a.value : second === b.second ? b.value : value(u),
        rate: h01 * (b.value - a.value) / span + h10 * leaving + h11 * arriving };
    };
  });
  const first = keys[0]!;
  const last = keys[keys.length - 1]!;
  function at(second: number, left: boolean) {
    if (second < first.second || (left &&
      second === first.second))
      return { value: first.value, rate: 0 };
    if (second > last.second || (!left &&
      second === last.second))
      return { value: last.value, rate: 0 };
    let i = 0;
    let j = pieces.length - 1;
    while (i < j) {
      const mid = Math.ceil((i + j) / 2);
      if (keys[mid]!.second < second || (!left &&
        keys[mid]!.second === second))
        i = mid;
      else j = mid - 1;
    }
    return pieces[i]!(second);
  }
  return { speed, extent, at };
}

interface IKey {
  readonly second: number;
  readonly value: number;
  readonly stop?: boolean;
  readonly velocity?: number;
  readonly after?: number;
}

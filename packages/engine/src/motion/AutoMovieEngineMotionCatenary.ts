import type {
  IAutoMovieMotionCatenary,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

/**
 * Flexible lines hung under gravity between two points, such as reins, lead
 * ropes, traces, leashes and cables.
 */
export namespace AutoMovieEngineMotionCatenary {
  /**
   * Hang a line of a given length between two points: a catenary in the
   * vertical plane through them when it is slack, a straight segment when it
   * is taut.
   *
   * A uniform, inextensible, perfectly flexible line under gravity along `−Y`
   * takes `y = a cosh((x − x_m) / a)` over its horizontal run `x`. With the
   * ends `h` apart horizontally and `v` apart vertically, a line of length
   * `L` satisfies `sqrt(L² − v²) = 2a sinh(h / 2a)` (Routh, A Treatise on
   * Analytical Statics, 1891, ch. X). Writing `ξ = h / 2a` this is
   * `sinh ξ / ξ = sqrt(L² − v²) / h`, whose left side increases strictly
   * from 1, so `ξ` is found by bisection between 0 and a bound where the left
   * side is known to exceed the right: `sqrt(6 (r − 1))` from
   * `sinh ξ ≥ ξ + ξ³ / 6`, or `2 ln(2r) + 1` from `sinh ξ ≥ (e^ξ − 1) / 2`,
   * whichever is smaller. The bisection halves until the bracket can no longer
   * be split in floating point, a fixed rule independent of the machine. The
   * vertex lies at `x_m = h/2 − a atanh(v / L)`.
   *
   * Points are placed by arc length in closed form: from the vertex, arc `s`
   * is at `x = x_m + a asinh(s / a)`, `y = sqrt(a² + s²)` above the vertex's
   * level minus `a`, so equal shares of the length are equal lengths of rope.
   * A line whose ends are vertically aligned hangs doubled in the limit
   * `a → 0`: straight down from the higher end and back up to the lower. A
   * line no longer than the straight distance between its ends is taut and
   * returned straight; a law that wants it to stretch or refuses it decides
   * that from `taut`.
   *
   * @param props The ends and the length.
   * @returns The hung line.
   */
  export function prepare(
    props: IAutoMovieMotionCatenary.IProps,
  ): IAutoMovieMotionCatenary.ICurve {
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.copy(props.from);
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.copy(props.to);
    const length: number = props.length;
    const dx: number = to.x - from.x;
    const dz: number = to.z - from.z;
    const v: number = to.y - from.y;
    const h: number = Math.hypot(dx, dz);
    if (length <= Math.hypot(h, v)) return prepareTaut(from, to);

    // The horizontal unit from `from` toward `to`; any for a vertical line,
    // whose run stays zero.
    const ux: number = h === 0 ? 1 : dx / h;
    const uz: number = h === 0 ? 0 : dz / h;
    const r: number = Math.sqrt((length - v) * (length + v)) / h;
    // `h = 0`, or a run so small that the ratio overflows, is the doubled
    // vertical limit a = 0.
    const a: number = r === Infinity ? 0 : h / (2 * shape(r));
    // Arc length from the vertex to `from` (negative when the vertex lies
    // toward `to`). In the limit a = 0 the rope runs (L − v) / 2 down from
    // `from` to the fold.
    const s0: number =
      a === 0
        ? -(length - v) / 2
        : a * Math.sinh(Math.atanh(v / length) - h / (2 * a));
    const xm: number = a === 0 ? 0 : h / 2 - a * Math.atanh(v / length);
    const aa: number = a * a;
    const s00: number = s0 * s0;
    const rise0: number = Math.sqrt(aa + s00);
    const xa: number = ux * a;
    const za: number = uz * a;

    function point(share: number): IAutoMovieVector3 {
      if (share === 0) return AutoMovieEngineVector3.copy(from);
      if (share === 1) return AutoMovieEngineVector3.copy(to);
      const s: number = s0 + share * length;
      const run: number = a === 0 ? 0 : xm + a * Math.asinh(s / a);
      // sqrt(a² + s²) − sqrt(a² + s0²), formed without cancellation.
      const rise: number = (s * s - s00) / (Math.sqrt(aa + s * s) + rise0);
      return {
        x: from.x + ux * run,
        y: from.y + rise,
        z: from.z + uz * run,
      };
    }
    const s1: number = s0 + length;
    return {
      taut: false,
      parameter: a,
      lowest: point(s0 >= 0 ? 0 : s1 <= 0 ? 1 : -s0 / length),
      point,
      tangent: (share: number): IAutoMovieVector3 => {
        const s: number = s0 + share * length;
        const norm: number = Math.hypot(a, s);
        // At the doubled line's fold the direction turns back; it is taken as
        // rising, toward `to`.
        if (norm === 0) return { x: 0, y: 1, z: 0 };
        return { x: xa / norm, y: s / norm, z: za / norm };
      },
    };
  }
}

/*
 * A taut line: straight between its ends.
 */
function prepareTaut(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieMotionCatenary.ICurve {
  const dx: number = to.x - from.x;
  const dy: number = to.y - from.y;
  const dz: number = to.z - from.z;
  const chord: number = Math.hypot(dx, dy, dz);
  const direction: IAutoMovieVector3 =
    chord === 0
      ? { x: 0, y: 1, z: 0 }
      : { x: dx / chord, y: dy / chord, z: dz / chord };
  return {
    taut: true,
    parameter: Infinity,
    lowest: from.y <= to.y ? { ...from } : { ...to },
    point: (share: number): IAutoMovieVector3 => {
      if (share === 0) return AutoMovieEngineVector3.copy(from);
      if (share === 1) return AutoMovieEngineVector3.copy(to);
      return {
        x: from.x + dx * share,
        y: from.y + dy * share,
        z: from.z + dz * share,
      };
    },
    tangent: (): IAutoMovieVector3 => ({ ...direction }),
  };
}

/*
 * The ξ > 0 with sinh ξ / ξ = r, for r > 1, to floating-point resolution
 * between 0 and a proven upper bound. `g(ξ) = sinh ξ - r ξ` is convex on
 * (0, ∞) and crosses zero once there, rising past it with the known
 * derivative `cosh ξ - r`, so a Newton step inside the bracket the signs keep,
 * replaced by the bracket's midpoint wherever it would leave it, closes the
 * bracket in a few reads instead of about fifty-five halvings (ruckig
 * 14c9814ff00e683daa3877028b422411d2264653, `include/ruckig/roots.hpp`,
 * `shrink_interval`, lines 337-390, MIT).
 */
function shape(r: number): number {
  let low: number = 0;
  let high: number = Math.min(
    Math.sqrt(6 * (r - 1)),
    2 * Math.log(2 * r) + 1,
  );
  let x: number = high;
  for (let i: number = 0; i < 2200; ++i) {
    if (Math.sinh(x) / x < r) low = x;
    else high = x;
    const slope: number = Math.cosh(x) - r;
    const newton: number =
      slope > 0 ? x - (Math.sinh(x) - r * x) / slope : NaN;
    // A Newton step that no longer moves the iterate is the root.
    if (newton === x) return x;
    const next: number =
      newton > low && newton < high ? newton : low + (high - low) / 2;
    if (next <= low || next >= high) break;
    x = next;
  }
  return low + (high - low) / 2;
}

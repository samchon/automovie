import type { IAutoMovieHumanMonotoneCubic } from "@automovie/interface";

/**
 * Monotone piecewise cubic Hermite interpolation through knots (Fritsch and
 * Carlson 1980, "Monotone piecewise cubic interpolation").
 *
 * Interior slopes are the harmonic mean of the neighbouring secants when those
 * agree in sign and zero otherwise, which keeps each piece between its knot
 * values, so the curve never overshoots a knot. End slopes are zero and the
 * value is held constant beyond the end knots: the curve is C1 everywhere,
 * including where it meets the held ends. Knots closer than `merge` in abscissa
 * are one knot (the first is kept), so two landmarks found at one place cannot
 * make a zero-width piece.
 */
export namespace AutoMovieHumanMonotoneCubic {
  /**
   * Prepare the monotone curve through the given knots.
   *
   * @param knots `[x, y]` pairs in any order, at least one.
   * @param merge Least abscissa spacing kept between knots; 0 keeps all.
   * @returns The interpolated value at an abscissa.
   */
  export function prepareInterpolate(
    knots: IAutoMovieHumanMonotoneCubic.InterpolateKnots,
    merge: number = 0,
  ): (x: number) => number {
    const k: (readonly [number, number])[] = [...knots]
      .sort(
        (a: readonly [number, number], b: readonly [number, number]): number =>
          a[0] - b[0],
      )
      .filter(
        (
          p: readonly [number, number],
          i: number,
          all: (readonly [number, number])[],
        ): boolean => i === 0 || p[0] - all[i - 1]![0] > merge,
      );
    const n: number = k.length;
    const spans: number[] = [];
    const secants: number[] = [];
    for (let j: number = 0; j + 1 < n; ++j) {
      const h: number = k[j + 1]![0] - k[j]![0];
      spans.push(h);
      secants.push((k[j + 1]![1] - k[j]![1]) / h);
    }
    const slopes: number[] = k.map((_, j: number): number => {
      if (j === 0 || j === n - 1) return 0;
      const a: number = secants[j - 1]!;
      const b: number = secants[j]!;
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });

    return (x: number): number => {
      if (n === 1 || x <= k[0]![0]) return k[0]![1];
      if (x >= k[n - 1]![0]) return k[n - 1]![1];

      let i: number = 0;
      while (k[i + 1]![0] < x) ++i;
      const [x0, y0] = k[i]!;
      const y1: number = k[i + 1]![1];
      const h: number = spans[i]!;
      const u: number = (x - x0) / h;
      const u2: number = u * u;
      const u3: number = u2 * u;
      return (
        (2 * u3 - 3 * u2 + 1) * y0 +
        (u3 - 2 * u2 + u) * h * slopes[i]! +
        (-2 * u3 + 3 * u2) * y1 +
        (u3 - u2) * h * slopes[i + 1]!
      );
    };
  }
}

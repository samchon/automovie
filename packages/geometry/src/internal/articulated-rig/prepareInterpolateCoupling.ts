/**
 * Prepare piecewise-linear interpolation over strictly increasing abscissae,
 * holding the first and last ordinates outside them.
 */
export function prepareInterpolateCoupling(
  xs: readonly number[],
  ys: readonly number[],
): (x: number) => number {
  const n: number = xs.length;
  if (n <= 1) {
    const y0: number = ys[0]!;
    return (): number => y0;
  }
  if (n === 2) {
    const x0: number = xs[0]!;
    const x1: number = xs[1]!;
    const y0: number = ys[0]!;
    const y1: number = ys[1]!;
    const dx: number = x1 - x0;
    const dy: number = y1 - y0;
    return (x: number): number => {
      if (x <= x0) return y0;
      if (x >= x1) return y1;
      return y0 + dy * ((x - x0) / dx);
    };
  }
  if (n === 3) {
    const x0: number = xs[0]!;
    const x1: number = xs[1]!;
    const x2: number = xs[2]!;
    const y0: number = ys[0]!;
    const y1: number = ys[1]!;
    const y2: number = ys[2]!;
    const dx0: number = x1 - x0;
    const dy0: number = y1 - y0;
    const dx1: number = x2 - x1;
    const dy1: number = y2 - y1;
    return (x: number): number => {
      if (x <= x0) return y0;
      if (x >= x2) return y2;
      if (x === x1) return y1;
      return x < x1
        ? y0 + dy0 * ((x - x0) / dx0)
        : y1 + dy1 * ((x - x1) / dx1);
    };
  }
  if (n === 4) {
    const x0: number = xs[0]!;
    const x1: number = xs[1]!;
    const x2: number = xs[2]!;
    const x3: number = xs[3]!;
    const y0: number = ys[0]!;
    const y1: number = ys[1]!;
    const y2: number = ys[2]!;
    const y3: number = ys[3]!;
    const dx0: number = x1 - x0;
    const dy0: number = y1 - y0;
    const dx1: number = x2 - x1;
    const dy1: number = y2 - y1;
    const dx2: number = x3 - x2;
    const dy2: number = y3 - y2;
    return (x: number): number => {
      if (x <= x0) return y0;
      if (x >= x3) return y3;
      if (x <= x1) return x === x1 ? y1 : y0 + dy0 * ((x - x0) / dx0);
      if (x <= x2) return x === x2 ? y2 : y1 + dy1 * ((x - x1) / dx1);
      return y2 + dy2 * ((x - x2) / dx2);
    };
  }
  const last: number = n - 1;
  const kx: Float64Array = Float64Array.from(xs);
  const ky: Float64Array = Float64Array.from(ys);
  const x0: number = kx[0]!;
  const xLast: number = kx[last]!;
  const y0: number = ky[0]!;
  const yLast: number = ky[last]!;
  return (x: number): number => {
    if (x <= x0) return y0;
    if (x >= xLast) return yLast;
    let lo: number = 0;
    let hi: number = last;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (kx[mid]! < x) lo = mid + 1;
      else hi = mid;
    }
    if (x === kx[lo]) return ky[lo]!;
    const prev: number = lo - 1;
    const u: number = (x - kx[prev]!) / (kx[lo]! - kx[prev]!);
    return ky[prev]! + (ky[lo]! - ky[prev]!) * u;
  };
}

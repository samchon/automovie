import type { IAutoMovieHumanMonotoneCubic } from "@automovie/interface";

/**
 * Prepare the monotone curve through the given knots.
 *
 * @param knots `[x, y]` pairs in any order, at least one.
 * @param merge Least abscissa spacing kept between knots; 0 keeps all.
 * @returns The interpolated value at an abscissa.
 */
export function humanMonotoneCubicPrepareInterpolate(
  knots: IAutoMovieHumanMonotoneCubic.InterpolateKnots,
  merge: number = 0,
): (x: number) => number {
  const inputCount: number = knots.length;
  let sortedX: Float64Array = new Float64Array(inputCount);
  let sortedY: Float64Array = new Float64Array(inputCount);
  let isSorted: boolean = true;
  let prevX: number = -Infinity;
  for (let idx: number = 0; idx < inputCount; ++idx) {
    const pair: readonly [number, number] = knots[idx]!;
    const px: number = pair[0];
    const py: number = pair[1];
    sortedX[idx] = px;
    sortedY[idx] = py;
    if (idx > 0 && !(px >= prevX)) isSorted = false;
    prevX = px;
  }
  if (!isSorted) {
    const order: number[] = new Array<number>(inputCount);
    for (let idx: number = 0; idx < inputCount; ++idx) order[idx] = idx;
    const unsortedX: Float64Array = sortedX;
    const unsortedY: Float64Array = sortedY;
    order.sort(
      (a: number, b: number): number => unsortedX[a]! - unsortedX[b]!,
    );
    sortedX = new Float64Array(inputCount);
    sortedY = new Float64Array(inputCount);
    for (let idx: number = 0; idx < inputCount; ++idx) {
      const src: number = order[idx]!;
      sortedX[idx] = unsortedX[src]!;
      sortedY[idx] = unsortedY[src]!;
    }
  }
  let keptCount: number = 0;
  for (let idx: number = 0; idx < inputCount; ++idx) {
    if (idx === 0 || sortedX[idx]! - sortedX[idx - 1]! > merge) ++keptCount;
  }
  let xs: Float64Array;
  let ys: Float64Array;
  if (keptCount === inputCount) {
    xs = sortedX;
    ys = sortedY;
  } else {
    xs = new Float64Array(keptCount);
    ys = new Float64Array(keptCount);
    let write: number = 0;
    for (let idx: number = 0; idx < inputCount; ++idx) {
      if (idx === 0 || sortedX[idx]! - sortedX[idx - 1]! > merge) {
        xs[write] = sortedX[idx]!;
        ys[write] = sortedY[idx]!;
        ++write;
      }
    }
  }
  const n: number = keptCount;
  const xFirst: number = xs[0]!;
  const yFirst: number = ys[0]!;
  if (n === 1) return (): number => yFirst;

  const xLast: number = xs[n - 1]!;
  const yLast: number = ys[n - 1]!;
  const spans: Float64Array = new Float64Array(n - 1);
  const secants: Float64Array = new Float64Array(n - 1);
  for (let j: number = 0; j + 1 < n; ++j) {
    const h: number = xs[j + 1]! - xs[j]!;
    spans[j] = h;
    secants[j] = (ys[j + 1]! - ys[j]!) / h;
  }
  const slopes: Float64Array = new Float64Array(n);
  for (let j: number = 1; j + 1 < n; ++j) {
    const a: number = secants[j - 1]!;
    const b: number = secants[j]!;
    slopes[j] = a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  }

  return (x: number): number => {
    if (x <= xFirst) return yFirst;
    if (x >= xLast) return yLast;

    let lo: number = 0;
    let hi: number = n - 2;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (xs[mid + 1]! < x) lo = mid + 1;
      else hi = mid;
    }
    const i: number = lo;
    const x0: number = xs[i]!;
    const y0: number = ys[i]!;
    const y1: number = ys[i + 1]!;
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

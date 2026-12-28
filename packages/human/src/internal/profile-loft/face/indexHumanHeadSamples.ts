import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Find the sampled section from which to look for the skin of one head.
 * Split its projection alternately along the two axes. A folded section
 * can put several places at the same point, so visit the far side also
 * on equality and give a tie to the first place in the original net.
 *
 * @param samples Nonempty net in sampling order.
 * @param a First coordinate in the projection, in millimetres.
 * @param b Second coordinate in the projection, in millimetres.
 * @returns Index of the nearest sample, by squared distance on the two axes.
 */
export function indexHumanHeadSamples(
  samples: readonly AutoMovieVector3Tuple[], a: 0 | 1 | 2, b: 0 | 1 | 2,
): (first: number, second: number) => number {
  const order = split(samples, a, b);
  return (first, second) => {
    let nearest = 0;
    let best = Infinity;
    function visit(from: number, to: number, across: boolean): void {
      if (from >= to || (best === 0 && nearest === 0)) return;
      const middle = (from + to) >>> 1;
      const index = order[middle]!;
      const at = samples[index]!;
      const x = at[a] - first;
      const y = at[b] - second;
      const distance = x * x + y * y;
      if (distance < best || (distance === best && index < nearest)) {
        best = distance;
        nearest = index;
      }
      const delta = across ? x : y;
      if (delta >= 0) {
        visit(from, middle, !across);
        if (delta * delta <= best) visit(middle + 1, to, !across);
      } else {
        visit(middle + 1, to, !across);
        if (delta * delta <= best) visit(from, middle, !across);
      }
    }
    visit(0, order.length, true);
    return nearest;
  };
}

/**
 * Sort each axis once. The middle sample on the splitting axis
 * separates two still ordered ranges of the other axis. Use the
 * original ordinal to split ties consistently. Only the final
 * permutation survives preparation, four bytes per sample.
 */
function split(
  samples: readonly AutoMovieVector3Tuple[], a: 0 | 1 | 2, b: 0 | 1 | 2,
): Uint32Array {
  const n = samples.length;
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const first = new Uint32Array(n);
  const second = new Uint32Array(n);
  const scratch = new Uint32Array(n);
  for (let i = 0; i < n; ++i) {
    const point = samples[i]!;
    x[i] = point[a];
    y[i] = point[b];
    first[i] = i;
    second[i] = i;
  }
  first.sort((i, j) => x[i]! - x[j]! || i - j);
  second.sort((i, j) => y[i]! - y[j]! || i - j);
  function divide(from: number, to: number, across: boolean): void {
    if (to - from < 2) return;
    const axis = across ? x : y;
    const order = across ? first : second;
    const other = across ? second : first;
    const middle = (from + to) >>> 1;
    const pivot = order[middle]!;
    const value = axis[pivot]!;
    let low = from;
    let high = middle + 1;
    for (let i = from; i < to; ++i) {
      const index = other[i]!;
      if (index === pivot) continue;
      const key = axis[index]!;
      if (key < value || (key === value && index < pivot)) scratch[low++] = index;
      else scratch[high++] = index;
    }
    scratch[middle] = pivot;
    for (let i = from; i < to; ++i) other[i] = scratch[i]!;
    divide(from, middle, !across);
    divide(middle + 1, to, !across);
  }
  divide(0, n, true);
  return first;
}

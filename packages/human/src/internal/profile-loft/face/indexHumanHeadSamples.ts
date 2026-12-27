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
  function split(indices: number[], first: boolean): IBranch | undefined {
    if (!indices.length) return undefined;
    const axis: number = first ? a : b;
    indices.sort((i, j) => samples[i]![axis]! - samples[j]![axis]!);
    const middle: number = Math.floor(indices.length / 2);
    return {
      index: indices[middle]!,
      low: split(indices.slice(0, middle), !first),
      high: split(indices.slice(middle + 1), !first),
    };
  }
  const root: IBranch = split(
    samples.map((_, i) => i),
    true,
  )!;
  return (first, second) => {
    let nearest: number = 0;
    let best: number = Infinity;
    function visit({ index, low, high }: IBranch, across: boolean): void {
      const at: AutoMovieVector3Tuple = samples[index]!;
      const x: number = at[a] - first;
      const y: number = at[b] - second;
      const distance: number = x * x + y * y;
      if (distance < best || (distance === best && index < nearest)) {
        best = distance;
        nearest = index;
      }
      const delta: number = across ? x : y;
      const near: IBranch | undefined = delta > 0 ? low : high;
      const far: IBranch | undefined = delta > 0 ? high : low;
      if (near) visit(near, !across);
      if (far && delta * delta <= best) visit(far, !across);
    }
    visit(root, true);
    return nearest;
  };
}

interface IBranch {
  readonly index: number;
  readonly low: IBranch | undefined;
  readonly high: IBranch | undefined;
}

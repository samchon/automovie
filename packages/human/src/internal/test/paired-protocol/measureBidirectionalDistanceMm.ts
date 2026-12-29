import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Compute bidirectional maximum and mean nearest-point distance between two 3D point clouds in mm. */
export function measureBidirectionalDistanceMm(
  a: readonly AutoMovieVector3Tuple[],
  b: readonly AutoMovieVector3Tuple[],
): {
  readonly refToHumanMax: number;
  readonly humanToRefMax: number;
  readonly symmetricMean: number;
} {
  const directed = (
    from: readonly AutoMovieVector3Tuple[],
    to: readonly AutoMovieVector3Tuple[],
  ): { readonly max: number; readonly mean: number } => {
    let maxD: number = 0;
    let sumD: number = 0;
    for (let i: number = 0; i < from.length; ++i) {
      const p = from[i]!;
      let best2: number = Infinity;
      for (let j: number = 0; j < to.length; ++j) {
        const q = to[j]!;
        const dx: number = p[0] - q[0];
        const dy: number = p[1] - q[1];
        const dz: number = p[2] - q[2];
        const d2: number = dx * dx + dy * dy + dz * dz;
        if (d2 < best2) best2 = d2;
      }
      const d: number = Math.sqrt(best2);
      if (d > maxD) maxD = d;
      sumD += d;
    }
    return { max: maxD, mean: from.length > 0 ? sumD / from.length : 0 };
  };
  const forward = directed(a, b);
  const reverse = directed(b, a);
  return {
    refToHumanMax: forward.max,
    humanToRefMax: reverse.max,
    symmetricMean: 0.5 * (forward.mean + reverse.mean),
  };
}

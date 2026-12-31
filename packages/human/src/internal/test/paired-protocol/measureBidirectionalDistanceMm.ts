import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Compute bidirectional maximum and mean nearest-point distance between two 3D point clouds in mm. */
export function measureBidirectionalDistanceMm(
  a: readonly AutoMovieVector3Tuple[],
  b: readonly AutoMovieVector3Tuple[],
  referenceNormals?: readonly AutoMovieVector3Tuple[],
  humanNormals?: readonly AutoMovieVector3Tuple[],
): {
  readonly refToHumanMax: number;
  readonly humanToRefMax: number;
  readonly symmetricMean: number;
  readonly signedProfileMm: readonly number[] | null;
  readonly minimumNormalDot: number | null;
} {
  if (!a.length || !b.length) throw new RangeError("Both point clouds must contain measurements.");
  const signedProfileMm: number[] | null = referenceNormals ? [] : null;
  let minimumNormalDot: number | null = null;
  const directed = (
    from: readonly AutoMovieVector3Tuple[],
    to: readonly AutoMovieVector3Tuple[],
    measureNormals: boolean,
  ): { readonly max: number; readonly mean: number } => {
    let maxD: number = 0;
    let sumD: number = 0;
    for (let i: number = 0; i < from.length; ++i) {
      const p = from[i]!;
      let best2: number = Infinity;
      let closest = -1;
      for (let j: number = 0; j < to.length; ++j) {
        const q = to[j]!;
        const dx: number = p[0] - q[0];
        const dy: number = p[1] - q[1];
        const dz: number = p[2] - q[2];
        const d2: number = dx * dx + dy * dy + dz * dz;
        if (d2 < best2) {
          best2 = d2;
          closest = j;
        }
      }
      if (measureNormals && referenceNormals) {
        const normal = referenceNormals[i]!;
        const q = to[closest]!;
        const length = Math.hypot(...normal);
        signedProfileMm!.push(((q[0] - p[0]) * normal[0] + (q[1] - p[1]) * normal[1] +
          (q[2] - p[2]) * normal[2]) / length);
        if (humanNormals) {
          const other = humanNormals[closest]!;
          const dot = (normal[0] * other[0] + normal[1] * other[1] + normal[2] * other[2]) /
            (length * Math.hypot(...other));
          minimumNormalDot = Math.min(minimumNormalDot ?? 1, dot);
        }
      }
      const d: number = Math.sqrt(best2);
      if (d > maxD) maxD = d;
      sumD += d;
    }
    return { max: maxD, mean: from.length > 0 ? sumD / from.length : 0 };
  };
  const forward = directed(a, b, true);
  const reverse = directed(b, a, false);
  return {
    signedProfileMm,
    minimumNormalDot,
    refToHumanMax: forward.max,
    humanToRefMax: reverse.max,
    symmetricMean: 0.5 * (forward.mean + reverse.mean),
  };
}

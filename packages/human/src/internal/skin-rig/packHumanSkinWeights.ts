import { AutoMovieGeometryText } from "@automovie/geometry";
import type { AutoMovieSkinJoint } from "@automovie/interface";

/**
 * Truncate nonnegative joint weights to `slots` (4 or 8) influences per
 * vertex (glTF 2.0 `JOINTS_0`/`WEIGHTS_0` + `JOINTS_1`/`WEIGHTS_1`), record
 * the discarded weight mass before renormalization, and normalize the kept
 * weights to sum to one.
 *
 * Given `mirror`, a pair of symmetric sides tied at the slot cut is dropped
 * together so midline vertices stay bilaterally symmetric.
 */
export function packHumanSkinWeights(
  accumulated: Iterable<readonly [AutoMovieSkinJoint, number]>,
  slots: 4 | 8,
  fallback: AutoMovieSkinJoint = "hips",
  mirror?: (joint: AutoMovieSkinJoint) => AutoMovieSkinJoint,
): {
  joints: AutoMovieSkinJoint[];
  weights: number[];
  discardedMass: number;
} {
  const entries: [AutoMovieSkinJoint, number][] = [];
  let totalAll: number = 0;
  for (const [joint, w] of accumulated) {
    if (w > 1e-9) {
      entries.push([joint, w]);
      totalAll += w;
    }
  }
  if (entries.length === 0 || totalAll <= 1e-12) {
    const joints: AutoMovieSkinJoint[] = new Array<AutoMovieSkinJoint>(
      slots,
    ).fill(fallback);
    const weights: number[] = new Array<number>(slots).fill(0);
    weights[0] = 1;
    return { joints, weights, discardedMass: 0 };
  }
  entries.sort(
    (
      a: [AutoMovieSkinJoint, number],
      b: [AutoMovieSkinJoint, number],
    ): number =>
      b[1] - a[1] || AutoMovieGeometryText.compareCodeUnits(a[0], b[0]),
  );
  const kept: [AutoMovieSkinJoint, number][] = entries.slice(0, slots);
  if (mirror !== undefined)
    while (kept.length > 1) {
      const [joint, w] = kept.at(-1)!;
      const other: AutoMovieSkinJoint = mirror(joint);
      const tied: boolean =
        other !== joint &&
        entries
          .slice(slots)
          .some(
            ([j, v]): boolean => j === other && Math.abs(v - w) <= 1e-12 * w,
          );
      if (!tied) break;
      kept.pop();
    }
  let keptSum: number = 0;
  for (const [, w] of kept) keptSum += w;
  const discardedMass: number = Math.max(0, (totalAll - keptSum) / totalAll);

  const primary: AutoMovieSkinJoint = kept[0]![0];
  const joints: AutoMovieSkinJoint[] = new Array<AutoMovieSkinJoint>(slots);
  const weights: number[] = new Array<number>(slots);
  let prefixSum: number = 0;
  for (let k: number = 0; k < slots; ++k) {
    if (k < kept.length - 1) {
      joints[k] = kept[k]![0];
      const normalized: number = kept[k]![1] / keptSum;
      weights[k] = normalized;
      prefixSum += normalized;
    } else if (k === kept.length - 1) {
      joints[k] = kept[k]![0];
      weights[k] = Math.max(0, 1 - prefixSum);
    } else {
      joints[k] = primary;
      weights[k] = 0;
    }
  }
  return { joints, weights, discardedMass };
}

import type {
  AutoMovieVector2Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/body/surface/AutoMovieHumanNativeScaleProfile";
import { humanNativeFeatureLawResolve } from "../../calibration/native-feature-law/humanNativeFeatureLawResolve";

/**
 * Carry the wall's local area-equivalent radius into its cubic relief nets.
 *
 * A transverse scale (a,b) multiplies section area by ab. Preserve the
 * relief height relative to the equal-area radius, hence sqrt(ab), while
 * keeping the placed displacement direction and material coordinates.
 * This is a scalar thickness law, not affine transport of the whole vector.
 * A height coefficient belongs to its basis support, regardless of the
 * patch name. The scale varies along long patches crossing several sites.
 */
export function resolveHumanTrunkReliefs(
  original: readonly IAutoMovieLoftRelief[],
  placed: readonly IAutoMovieLoftRelief[],
  wall: AutoMovieHumanNativeScaleProfile.IScale,
): IAutoMovieLoftRelief[] {
  const fixed: AutoMovieVector2Tuple = wall.constant ?? [1, 1];
  const nets: IAutoMovieLoftRelief[] = humanNativeFeatureLawResolve(
    original,
    placed,
    (): AutoMovieVector2Tuple => fixed,
    (station: number): number => station,
  );
  if (wall.constant !== null) return nets;
  for (const net of nets) {
    const { rows, columns, stations, heights }: IAutoMovieLoftRelief = net;
    // Core's uniform cubic spans [0, rows - 3]. The three inner knots
    // of basis i average to i - 1 (Greville abscissa). Sampling scales
    // there reproduces affine scale on a constant interior height. For a
    // varying profile this approximates the product within the original
    // spline space, preserving C2 and the three zero rows at either end.
    const pitch: number = (stations.end - stations.start) / (rows - 3);
    let scaled: number[] | undefined;
    for (let i: number = 3; i < rows - 3; ++i) {
      const [a, b]: AutoMovieVector2Tuple =
        wall(stations.start + (i - 1) * pitch);
      const amplitude: number = Math.sqrt(a * b);
      if (amplitude === 1) continue;
      // Detects arithmetic overflow from wall scale product sqrt(a * b).
      if (amplitude <= 0 || amplitude === Infinity)
        throw new RangeError("Invalid trunk relief scale at " + net.name);
      scaled ??= heights.slice();
      const end: number = (i + 1) * columns;
      for (let k: number = i * columns; k < end; ++k) {
        const height: number = heights[k]! * amplitude;
        // Detects arithmetic overflow from relief amplitude scaling.
        if (Math.abs(height) === Infinity)
          throw new RangeError("Unrepresentable trunk relief at " + net.name);
        scaled[k] = height;
      }
    }
    if (scaled !== undefined) net.heights = scaled;
  }
  return nets;
}

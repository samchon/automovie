import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IHumanBreastAttachmentParams } from "./IHumanBreastAttachmentParams";

const smoothstep: (t: number) => number =
  AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;

/**
 * Partition axial mammary port chord changes between mound axial advance and
 * residual chest-wall displacement.
 *
 * Mathematical basis (`Derived` extremum-centring + `ESTIMATE` sharing thresholds):
 * - Let `baseline = max_k ||prior_k|| > 0`, `reach_k = next_k . a`,
 *   `delta_k = (next_k - prior_k) . a`, `low = min delta_k`, `high = max delta_k`.
 * - Severity `sigma = max(-min reach_k, high - forwardExcessFactor * baseline)`
 *   measures buried chord reversal and excessive anterior lip elongation.
 * - Sharing fraction `share = smootherstep(sigma / baseline) in [0, 1]`.
 * - When `share === 0`, the mound stays fixed (`advance = 0`) and only positive
 *   changes enter the upper chest wall (`residual_k = max(0, delta_k)`).
 * - When `share > 0`, the mound advances by
 *   `advance = share * max(-(high + low) / 2, -rearwardSpanShare * exposedSpanMm)`
 *   to centre residual extrema without collapsing more than `rearwardSpanShare`
 *   of the exposed mound span, leaving `residual_k = delta_k + advance`.
 *
 * @param reach Axial projections of current port chords along mound axis, mm.
 * @param delta Axial chord changes (`current - baseline`) along mound axis, mm.
 * @param baseline Maximum Euclidean length of baseline chords, mm (non-negative).
 * @param exposedSpanMm Exposed axial span of the breast mound beyond its rail, mm (non-negative).
 * @param params Injectable attachment sharing thresholds.
 * @returns `{ share, advance, residual }`.
 */
export function computeHumanBreastAttachmentShare(
  reach: readonly number[],
  delta: readonly number[],
  baseline: number,
  exposedSpanMm: number,
  params: Pick<
    IHumanBreastAttachmentParams,
    "forwardExcessFactor" | "rearwardSpanShare"
  >,
): {
  readonly share: number;
  readonly advance: number;
  readonly residual: number[];
} {
  if (reach.length === 0 || reach.length !== delta.length)
    throw new Error(
      "breast attachment share requires non-empty equal-length reach and delta arrays",
    );
  if (baseline < 0 || exposedSpanMm < 0)
    throw new Error(
      "breast attachment baseline and exposed span must be non-negative",
    );
  if (params.forwardExcessFactor <= 0)
    throw new Error("breast attachment forwardExcessFactor must be positive");
  if (params.rearwardSpanShare <= 0 || params.rearwardSpanShare > 1)
    throw new Error("breast attachment rearwardSpanShare must lie in (0, 1]");

  const low: number = Math.min(...delta);
  const high: number = Math.max(...delta);
  const severity: number = Math.max(
    -Math.min(...reach),
    high - params.forwardExcessFactor * baseline,
  );
  const share: number = baseline > 0 ? smoothstep(severity / baseline) : 0;
  const advance: number =
    share === 0
      ? 0
      : share *
        Math.max(-(high + low) / 2, -params.rearwardSpanShare * exposedSpanMm);
  const residual: number[] = delta.map((value: number): number =>
    share === 0 ? Math.max(0, value) : value + advance,
  );
  return { share, advance, residual };
}

import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IHumanBreastAttachmentParams } from "./IHumanBreastAttachmentParams";

const smoothstep: (t: number) => number =
  AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;

/**
 * Evaluate the C2 anatomical wall modulation factor (excluding outer loop fade)
 * at normalized port polar coordinates `(radius, phase)` and trunk station `stationMm`.
 *
 * Mathematical basis (`Derived` C2 smoothstep product + `ESTIMATE` transition bounds):
 * - `inner = S((radius - innerFadeStart) / innerFadeSpan)` vanishes inside the
 *   discarded port opening.
 * - `upper = S((cos(phase) + upperCosOffset) / upperCosSpan)` weights the
 *   superior chest wall; for negative (buried) residuals under shared load,
 *   `lower = lowerNegativeRetention * share` keeps inferior wall relief active
 *   via `fold = lower + (1 - lower) * upper`.
 * - `floor = share === 0 ? 1 : S((stationMm - underbustMm) / underbustRiseMm)`
 *   prevents shared chest-wall relief from crossing below the inframammary plane.
 *
 * @param radius Normalized radial coordinate in the port ellipse chart.
 * @param phase Angular phase in the port ellipse chart, radians (0 superior, pi inferior).
 * @param stationMm Trunk axial station, mm.
 * @param underbustMm Measured underbust plane station, mm.
 * @param shift Axial residual displacement at `phase`, mm.
 * @param share Load-sharing fraction in `[0, 1]`.
 * @param params Injectable wall fade parameters.
 * @returns Modulated displacement `inner * fold * floor * shift`, mm.
 */
export function evaluateHumanBreastWallMask(
  radius: number,
  phase: number,
  stationMm: number,
  underbustMm: number,
  shift: number,
  share: number,
  params: Pick<
    IHumanBreastAttachmentParams,
    | "innerFadeStart"
    | "innerFadeSpan"
    | "upperCosOffset"
    | "upperCosSpan"
    | "lowerNegativeRetention"
    | "underbustRiseMm"
  >,
): number {
  if (params.innerFadeStart < 0 || params.innerFadeStart >= 1)
    throw new Error("breast wall mask innerFadeStart must lie in [0, 1)");
  if (
    params.innerFadeSpan <= 0 ||
    params.upperCosSpan <= 0 ||
    params.underbustRiseMm <= 0
  )
    throw new Error("breast wall mask transition spans must be positive");
  if (params.lowerNegativeRetention < 0 || params.lowerNegativeRetention > 1)
    throw new Error("breast wall mask lowerNegativeRetention must lie in [0, 1]");
  if (share < 0 || share > 1)
    throw new Error("breast wall mask share must lie in [0, 1]");

  const inner: number = smoothstep(
    (radius - params.innerFadeStart) / params.innerFadeSpan,
  );
  const upper: number = smoothstep(
    (Math.cos(phase) + params.upperCosOffset) / params.upperCosSpan,
  );
  const lower: number = shift < 0 ? params.lowerNegativeRetention * share : 0;
  const fold: number = lower + (1 - lower) * upper;
  const floor: number =
    share === 0
      ? 1
      : smoothstep((stationMm - underbustMm) / params.underbustRiseMm);
  return inner * fold * shift * floor;
}

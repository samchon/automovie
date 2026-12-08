import { humanNativeScaleProfileSmooth } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileSmooth";
import type { IHumanNosePortRetreatParams } from "./IHumanNosePortRetreatParams";

/**
 * Compute sill-profile attenuation `sillScale in [0, 1]` and receiving-rail
 * retreat `railRetreatMm in [0, maxRetreatMm]` under leptorrhine nasal
 * depth-over-breadth ratio excess `depthExcess >= 0`.
 *
 * Mathematical basis (`Derived` piecewise smoothstep + `ESTIMATE` thresholds):
 * - `sillScale = clamp(1 - depthExcess / sillFadeExcess, 0, 1)` linearly
 *   attenuates any inward sill profile to zero as `depthExcess` reaches
 *   `sillFadeExcess`.
 * - Beyond `sillFadeExcess`, `requestedRetreat = maxRetreatMm * S((depthExcess -
 *   sillFadeExcess) / (fullRetreatExcess - sillFadeExcess))` rises `C^2`-smoothly
 *   to `maxRetreatMm`, and is applied only when strictly less than the
 *   available nose source domain room `railRoomMm` so the receiving rail never
 *   exits the nose source.
 */
export function computeHumanNosePortRetreat(
  depthExcess: number,
  railRoomMm: number,
  params: IHumanNosePortRetreatParams,
): { readonly sillScale: number; readonly railRetreatMm: number } {
  if (depthExcess < 0)
    throw new Error("nose port retreat requires non-negative depthExcess");
  if (
    !(params.sillFadeExcess > 0) ||
    !(params.fullRetreatExcess > params.sillFadeExcess) ||
    params.maxRetreatMm < 0
  )
    throw new Error("nose port retreat requires ordered positive excess thresholds");
  const sillScale: number = Math.max(
    0,
    1 - depthExcess / params.sillFadeExcess,
  );
  const requested: number =
    params.maxRetreatMm *
    humanNativeScaleProfileSmooth(
      (depthExcess - params.sillFadeExcess) /
        (params.fullRetreatExcess - params.sillFadeExcess),
    );
  const railRetreatMm: number = requested < railRoomMm ? requested : 0;
  return { sillScale, railRetreatMm };
}

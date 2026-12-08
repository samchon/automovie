import { HUMAN_EYE_LAW_PUBLISHED_PARAMS } from "./HUMAN_EYE_LAW_PUBLISHED_PARAMS";
import type { IHumanEyeLawParams } from "./IHumanEyeLawParams";

/**
 * Outer palpebral shell radius about the eyeball centre: `globeRadiusMm +
 * lidThicknessMm`, mm.
 *
 * Basis: `Derived` concentric shell offset over injectable ocular biometry
 * (`Source` defaults from `params`: Van der Walt & Oettle 2025 globe radius
 * and Surve et al. 2018 UBM upper-lid thickness). Provisional limitation:
 * concentricity fails medially where the medial canthal tendon bridges off the
 * globe toward the anterior lacrimal crest.
 */
export function humanEyeLawRadius(
  globeRadiusMm?: number,
  lidThicknessMm?: number,
  params: IHumanEyeLawParams = HUMAN_EYE_LAW_PUBLISHED_PARAMS,
): number {
  const globe: number = globeRadiusMm ?? params.defaultGlobeRadiusMm;
  const lid: number = lidThicknessMm ?? params.defaultUpperLidThicknessMm;
  if (!(globe > 0))
    throw new Error("eye law: globe radius must be positive");
  if (lid < 0)
    throw new Error("eye law: lid thickness must be non-negative");
  return globe + lid;
}

import { HUMAN_EYE_LAW_PUBLISHED_PARAMS } from "./HUMAN_EYE_LAW_PUBLISHED_PARAMS";
import type { IHumanEyeLawInput } from "./IHumanEyeLawInput";
import type { IHumanEyeLawParams } from "./IHumanEyeLawParams";

/**
 * Evaluate the palpebral margin radial distance from the pupil centre at
 * bearing `degrees` (0 nasal, 90 superior, 180 temporal, 270 inferior), mm.
 *
 * Mathematical and anatomical basis:
 * - Scales piecewise-linear normalized radial ratios (`profile(theta) / profile(MRD)`)
 *   by the subject's own MRD1 (`eye.above`) or MRD2 (`eye.below`), preserving
 *   dimensionless contour shape across individual fissure heights (`Source`:
 *   Shin et al. 2025 upper; PMC11179404 lower).
 * - Blink fraction `blink in [0, 1]` interpolates the upper margin linearly
 *   toward the vertical reflection of the lower margin so `blink = 1` closes
 *   the fissure symmetrically at the pupil meridian (`Derived` kinematic map).
 */
export function humanEyeLawMargin(
  eye: IHumanEyeLawInput,
  degrees: number,
  blink: number = 0,
  params: IHumanEyeLawParams = HUMAN_EYE_LAW_PUBLISHED_PARAMS,
): number {
  if (!(eye.above > 0 && eye.below > 0))
    throw new Error("eye law: upper and lower margin distances must be positive");
  if (blink < 0 || blink > 1)
    throw new Error("eye law: blink fraction must lie in [0, 1]");
  const upper: readonly number[] = eye.upperProfile ??
    params.upperRadialProfile;
  const lower: readonly number[] = eye.lowerProfile ??
    params.lowerRadialProfile;
  if (
    upper.length !== UPPER_SAMPLE_COUNT ||
    lower.length !== LOWER_SAMPLE_COUNT
  )
    throw new Error(
      "eye law: a margin profile has thirteen values above and eleven below",
    );
  if (!(upper[6]! > 0 && lower[5]! > 0))
    throw new Error("eye law: central MRD profile reference values must be positive");
  if (degrees >= 0 && degrees <= 180) {
    const open: number = eye.above * readRatio(upper, 0, 6, degrees);
    return blink === 0
      ? open
      : open -
          blink *
            (open +
              (degrees >= 15 && degrees <= 165
                ? eye.below * readRatio(lower, 195, 5, 360 - degrees)
                : 0));
  }
  if (degrees >= 195 && degrees <= 345)
    return eye.below * readRatio(lower, 195, 5, degrees);
  throw new Error(
    "eye law: no margin profile is published at " + degrees + " degrees",
  );
}
const UPPER_SAMPLE_COUNT: number = 13;

const LOWER_SAMPLE_COUNT: number = 11;

function readRatio(
  profile: readonly number[],
  firstDeg: number,
  unitIndex: number,
  degrees: number,
): number {
  const at: number = (degrees - firstDeg) / 15;
  const k: number = Math.min(profile.length - 2, Math.max(0, Math.floor(at)));
  return (
    (profile[k]! + (at - k) * (profile[k + 1]! - profile[k]!)) /
    profile[unitIndex]!
  );
}

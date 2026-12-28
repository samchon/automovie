import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanSex,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import { HUMAN_BODY_FAT_MEN_NATURAL_WAIST } from "./HUMAN_BODY_FAT_MEN_NATURAL_WAIST";

const LN10: number = AutoMovieGeometryMath.log(10);

/**
 * The US Navy circumference estimate of body fat percentage, in its
 * centimetre form with Siri's density equation: women from the natural
 * waist, hip and neck, men from the navel-level abdomen and neck, both with
 * stature. The neck girth is taken below the larynx, as the neck control is.
 *
 * @param sex The person's sex, which selects the equation.
 * @param stature Stature, mm.
 * @param neckGirth Neck girth below the larynx, mm.
 * @param waist Natural waist girth, mm.
 * @param hip Hip (buttock) girth, mm.
 * @param notes Optional diagnostic sink for unusable measurements and estimates outside `[3, 70]` percent.
 * @returns Body fat percentage, held inside the typed field's bounds, 3 to 70.
 */
export function humanBodyFatNavy(
  sex: AutoMovieHumanSex,
  stature: number,
  neckGirth: number,
  waist: number,
  hip: number,
  notes?: IAutoMovieConstructionDiagnostic[],
): number {
  function cm(mm: number): number {
    return mm / 10;
  }
  const neck: number = cm(neckGirth);
  const spread: number =
    sex === "female"
      ? cm(waist + hip) - neck
      : cm(
          (waist -
            HUMAN_BODY_FAT_MEN_NATURAL_WAIST.a -
            HUMAN_BODY_FAT_MEN_NATURAL_WAIST.buttock * hip) /
            HUMAN_BODY_FAT_MEN_NATURAL_WAIST.omphalion,
        ) - neck;
  // The sum of the tapes or the conversion to omphalion may overflow before the logarithm.
  const height = cm(stature);
  const usable = spread > 0 && !AutoMovieGeometryMath.overflowsBinary64(spread);
  if (!usable || !(height > 0) || AutoMovieGeometryMath.overflowsBinary64(height)) {
    notes?.push({
      node: "body",
      contract: "bodyFatPercentage",
      detail: usable
        ? "US Navy body-fat estimate unavailable because the stature has no usable logarithm. Used the lower bound of 3.0%."
        : "US Navy body-fat estimate unavailable because the measurement spread has no usable logarithm. Used the lower bound of 3.0%.",
    });
    return 3;
  }
  const percent: number = sex === "female"
    ? 495 / (1.29579 - 0.35004 * log10(spread) + 0.221 * log10(height)) - 450
    : 495 / (1.0324 - 0.19077 * log10(spread) + 0.15456 * log10(height)) - 450;

  // The typed field's bounds hold the estimate: a tape set no adult shows
  // would otherwise leave them.
  const clamped: number = Math.min(70, Math.max(3, percent));
  if (3 <= percent && percent <= 70) return percent;
  notes?.push({
    node: "body",
    contract: "bodyFatPercentage",
    detail: `US Navy body-fat estimate (${percent.toFixed(1)}%) fell outside the admitted [3, 70]% range and was clamped to ${clamped.toFixed(1)}%.`,
  });
  return clamped;
}

function log10(value: number): number {
  return AutoMovieGeometryMath.log(value) / LN10;
}

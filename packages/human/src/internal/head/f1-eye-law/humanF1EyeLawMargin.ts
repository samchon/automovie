import type { AutoMovieHumanF1EyeLaw } from "../../../generation/AutoMovieHumanF1EyeLaw";

/**
 * A margin's distance from the pupil's centre along a direction, mm: the upper margin for 0 to 180 degrees, the lower for 195 to 345.
 * Between 180 and 195 and between 345 and 360 the margins run to the canthi and no profile is published; the law refuses those.
 *
 * `blink` in [0, 1] lowers the upper margin: at each of its directions the distance falls by that share of the way to the reflection of
 * the lower margin's distance in the pupil's level, so at 1 the upper margin lies on the lower one's mirror through that level and the
 * fissure is shut at the pupil. It is the measure a lid's turn about the canthal line is solved from, not that turn itself.
 */
export function humanF1EyeLawMargin(eye: AutoMovieHumanF1EyeLaw.IEye, degrees: number, blink: number = 0): number {
  const upper: readonly number[] = eye.upperProfile ?? UPPER_MM;
  const lower: readonly number[] = eye.lowerProfile ?? LOWER_MM;
  if (upper.length !== UPPER_MM.length || lower.length !== LOWER_MM.length) throw new Error("eye law: a margin profile has thirteen values above and eleven below");
  if (degrees >= 0 && degrees <= 180) {
    const open: number = eye.above * ratio(upper, 0, 6, degrees);
    return blink === 0
      ? open
      : open - blink * (open + (degrees >= 15 && degrees <= 165 ? eye.below * ratio(lower, 195, 5, 360 - degrees) : 0));
  }
  if (degrees >= 195 && degrees <= 345) return eye.below * ratio(lower, 195, 5, degrees);
  throw new Error(
    "eye law: no margin profile is published at " + degrees + " degrees",
  );
}

/**
 * The upper margin's distance from the pupil's centre every 15 degrees from 0 (nasal) to 180 (temporal), mm: Shin et al. 2025, women,
 * right eye (read through a page reader; the digits want one check against the paper's table before a fit relies on them).
 */
const UPPER_MM: readonly number[] = [
  9.12, 7.24, 6.0, 5.23, 4.78, 4.59, 4.62, 4.87, 5.4, 6.28, 7.66, 9.73, 12.15,
];

/**
 * The lower margin's distance every 15 degrees from 195 (temporal) to 345 (nasal), mm: PMC11179404, women aged 20 to 29 (page reader).
 */
const LOWER_MM: readonly number[] = [
  7.51, 5.86, 4.78, 4.12, 3.75, 3.58, 3.57, 3.87, 4.5, 5.86, 8.61,
];

/**
 * A published profile read linearly at an angle, as its ratio to its value at the profile's sample `unit`.
 */
function ratio(profile: readonly number[], first: number, unit: number, degrees: number): number {
  const at: number = (degrees - first) / 15;
  const k: number = Math.min(profile.length - 2, Math.max(0, Math.floor(at)));
  return (profile[k]! + (at - k) * (profile[k + 1]! - profile[k]!)) / profile[unit]!;
}

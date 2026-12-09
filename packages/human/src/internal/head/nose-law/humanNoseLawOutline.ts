import type { IHumanNoseLawInput } from "./IHumanNoseLawInput";
import { humanNoseLawTip } from "./humanNoseLawTip";

/**
 * Evaluate the piecewise-linear sagittal nasal profile projection ahead of the
 * subnasale-to-nasion axis at station `t` (mm from subnasale).
 *
 * Basis: `Derived` straight columellar and dorsal segments from
 * {@link humanNoseLawTip}. Provisional limitation (`ESTIMATE` profile shape):
 * straight dorsum and columella chords neglect anatomical rhinion hump/concavity
 * and supratip/lobular curvature until multi-subject sagittal profile curvature
 * parameters are calibrated.
 */
export function humanNoseLawOutline(
  nose: IHumanNoseLawInput,
  t: number,
): number {
  const [station, ahead]: [number, number] = humanNoseLawTip(nose);
  if (t <= 0 || t >= nose.height) return 0;
  return t <= station
    ? (ahead * t) / station
    : (ahead * (nose.height - t)) / (nose.height - station);
}

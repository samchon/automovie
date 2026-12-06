/**
 * The calibration's endpoint-flat quintic share, held at 0 and 1 outside its interval; the same expression term for term.
 */
export function humanNativeScaleProfileSmooth(t: number): number {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (10 + t * (-15 + 6 * t));
}

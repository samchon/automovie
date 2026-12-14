import { preparePlateau } from "./preparePlateau";

/** Prepare one smooth rise and release with no hold. */
export function preparePulse(
  start: number,
  peak: number,
  end: number,
): (t: number) => number {
  return preparePlateau(start, peak, peak, end);
}

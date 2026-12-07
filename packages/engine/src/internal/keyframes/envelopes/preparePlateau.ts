import { prepareRamp } from "./prepareRamp";

/**
 * Prepare a rise, hold and release through four ordered local seconds.
 *
 * Return 0 outside [start, end). Equal adjacent times omit that stage.
 */
export function preparePlateau(
  start: number,
  riseEnd: number,
  releaseStart: number,
  end: number,
): (t: number) => number {
  const rise: (t: number) => number = prepareRamp(start, riseEnd);
  const release: (t: number) => number = prepareRamp(releaseStart, end);
  return (t: number): number => {
    if (t < start || t >= end) return 0;
    if (t < riseEnd) return rise(t);
    if (t < releaseStart) return 1;
    return 1 - release(t);
  };
}

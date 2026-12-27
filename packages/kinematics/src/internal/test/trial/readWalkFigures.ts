/**
 * Speed, step and period of the walk of the trial.
 *
 * @param stature Metres.
 * @reference [Grieve and Gear (1966)](https://doi.org/10.1080/00140136608964399): step length scaling as `1.2 Fr^(1/4)` hip heights (with `Fr = 0.25` chosen here).
 */
export function readWalkFigures(stature: number): {
  /** Metres per second. */
  readonly speed: number;
  /** Metres. */
  readonly step: number;
  /** Seconds of one pass, which has two steps. */
  readonly period: number;
} {
  const leg: number = 0.53 * stature;
  const speed: number = 0.5 * Math.sqrt(9.80665 * leg);
  const step: number = 1.2 * Math.SQRT1_2 * leg;
  return { speed, step, period: (2 * step) / speed };
}

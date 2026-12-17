/** Angular search resolution and station error budget for web sections. */
export interface IHumanDigitFanSampling {
  readonly valleyIntervals: number;
  readonly valleyBisections: number;
  readonly rootPhases: number;
  readonly rootBisections: number;
  readonly rootToleranceMm: number;
  readonly rootBracketRadii: number;
  readonly rootIntervals: number;
  readonly headingPhases: number;
  readonly headingScale: number;
}

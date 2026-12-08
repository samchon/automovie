/** One rotational cross-section of a seated eye globe or orbital pocket along its gaze axis, mm. */
export interface IHumanEyeGlobeSection {
  readonly station: number;
  readonly upper: number;
  readonly lower: number;
  readonly lateral: number;
  readonly medial: number;
}

/** The seconds a doctor run inspects of one scene. */
export interface IDoctorTimes {
  /** Seconds in rising order. */
  readonly seconds: readonly number[];

  /** Frames worth inspecting that were left out to bound the time. */
  readonly omitted: number;
}

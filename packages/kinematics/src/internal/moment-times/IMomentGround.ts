/** What the moments and the durations of a staging say about each other, whatever is decided about them. */
export interface IMomentGround {
  /** Whether each duration is stated by whoever owns its later moment, or by a limit, as `isOwnDuration` tells. */
  readonly own: readonly boolean[];

  /** The moments that wait for each moment as long as nobody has decided their seconds. */
  readonly waits: readonly (readonly number[])[];
}

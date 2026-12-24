/** One version of an OpenTimelineIO schema that the writer can state. */
export interface IOtioVersion {
  /** Number after the name of the schema. */
  readonly version: number;

  /** Restate the fields of the next newer version. Absent for the newest. */
  readonly lower?: (
    fields: Record<string, unknown>,
  ) => Record<string, unknown>;
}

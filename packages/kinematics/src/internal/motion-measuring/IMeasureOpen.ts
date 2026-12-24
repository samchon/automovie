/** A span for which a measure has no range. */
export interface IMeasureOpen {
  /** The variant. */
  readonly type: "open";

  /** What is missing: a field of a rig, a body that is absent, a service, or a direction. */
  readonly missing: string;

  /** Whether a shorter span could have one. What is missing is missing in every part else. */
  readonly halve: boolean;
}

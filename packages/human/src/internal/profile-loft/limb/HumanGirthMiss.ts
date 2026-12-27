/** Told of a measure of the person that the skin does not reach: its name, its place on the limb, and what was asked and drawn in millimetres. */
export type HumanGirthMiss = ((
  measure: string,
  place: number,
  asked: number,
  drawn: number,
  fit?: string,
) => void) & {
  /** The tape has no measured length, so no numerical error can be reported. */
  readonly missing?: (
    measure: string,
    place: number,
    asked: number,
    reason: string,
  ) => void;
};

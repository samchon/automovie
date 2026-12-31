/** Reports a missed measure and its location, in millimetres unless the caller specifies degrees. */
export type HumanGirthMiss = ((
  measure: string,
  place: number,
  asked: number,
  drawn: number,
  fit?: string,
  unit?: "degrees",
) => void) & {
  /** The tape has no measured length, so no numerical error can be reported. */
  readonly missing?: (
    measure: string,
    place: number,
    asked: number,
    reason: string,
  ) => void;
};

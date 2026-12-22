/**
 * The seconds the eyes take to jump, and those each degree adds: the line of
 * Carpenter 1988, Movements of the Eyes, 2nd ed. Beyond the widest jump of the
 * eyes alone the head carries the rest of the turn.
 */
const JUMP: { readonly least: number; readonly degree: number; readonly widest: number } =
  { least: 0.021, degree: 0.0022, widest: 30 };

/** Read how long the eyes take to jump over an angle, in seconds. */
export function saccadeSeconds(degrees: number): number {
  return JUMP.least + JUMP.degree * Math.min(JUMP.widest, degrees);
}

export namespace saccadeSeconds {
  /** The longest jump. */
  export const LONGEST: number = JUMP.least + JUMP.degree * JUMP.widest;
}

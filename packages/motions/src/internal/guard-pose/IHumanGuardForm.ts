/**
 * One performer's fighting stance for one take (`HUMAN_GUARD_RANGES`), read
 * once at the skill with its style and scatter.
 */
export interface IHumanGuardForm {
  /** The stance's length along its line, in shoulder widths. */
  length: number;

  /** The body's turn from the line, degrees. */
  turn: number;

  /** Both knees' flexion, degrees. */
  knee: number;

  /** The chin's tuck, degrees. */
  tuck: number;

  /** The held root's bounce as a share of the sink. */
  bounce: number;

  /** The bounce's cycles per second. */
  rate: number;
}

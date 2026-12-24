/** Not tested, because something it needs is missing or failed. */
export interface IAutoMovieStagingOutcomeUntested {
  /** The variant. */
  readonly type: "untested";

  /** What is missing: a field of a rig, a statement or a part of the compiler. */
  readonly missing: string;
}

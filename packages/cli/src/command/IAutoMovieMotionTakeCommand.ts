/** Save, reopen or branch a source-bound motion take. */
export interface IAutoMovieMotionTakeCommand {
  /** Selects the motion-take operation. */
  command: "motion-take";

  /** Remaining command arguments in their original order. */
  args: string[];
}

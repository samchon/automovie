/** Record or summarize a production's first delivery candidates. */
export interface IAutoMovieCandidateCommand {
  /** Selects the candidate operation. */
  command: "candidate";

  /** Remaining command arguments in their original order. */
  args: string[];
}

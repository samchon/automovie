import type { IAutoMovieCliCandidateChange } from "../../candidate/IAutoMovieCliCandidateChange";

/** Open, add a request to or complete one output's record. */
export interface ICandidateChangeCommand {
  /** Discriminant. */
  type: "change";

  /** The commissioned output's name. */
  output: string;

  /** The step to apply. */
  change: Exclude<
    IAutoMovieCliCandidateChange,
    IAutoMovieCliCandidateChange.IPresent
  >;
}

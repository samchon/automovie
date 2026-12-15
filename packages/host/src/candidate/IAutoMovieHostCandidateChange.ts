import type { IAutoMovieHostCandidateRecord } from "./IAutoMovieHostCandidateRecord";

/** One recorded step of a commissioned output's first-candidate record. */
export type IAutoMovieHostCandidateChange =
  | IAutoMovieHostCandidateChange.IOpen
  | IAutoMovieHostCandidateChange.IPresent
  | IAutoMovieHostCandidateChange.IRequest
  | IAutoMovieHostCandidateChange.IComplete;

/** The steps of a first-candidate record. */
export namespace IAutoMovieHostCandidateChange {
  /** Open the record at intake. */
  export interface IOpen {
    /** Discriminates the opening step. */
    type: "open";

    /** The commissioned deliverable. */
    commission: IAutoMovieHostCandidateRecord.Commission;

    /** The production's kind. */
    production: IAutoMovieHostCandidateRecord.Production;

    /**
     * ISO 8601 UTC instant of intake.
     *
     * @format date-time
     */
    at: string;
  }

  /** Record the first presented candidate. */
  export interface IPresent {
    /** Discriminates the presentation step. */
    type: "present";

    /** The presented candidate. */
    candidate: IAutoMovieHostCandidateRecord.ICandidate;
  }

  /** Add one user request against the first candidate. */
  export interface IRequest {
    /** Discriminates the request step. */
    type: "request";

    /** The user's request. */
    request: IAutoMovieHostCandidateRecord.IRequest;
  }

  /** End the user's review of the first candidate. */
  export interface IComplete {
    /** Discriminates the completion step. */
    type: "complete";

    /**
     * ISO 8601 UTC instant at which the review ended.
     *
     * @format date-time
     */
    at: string;
  }
}

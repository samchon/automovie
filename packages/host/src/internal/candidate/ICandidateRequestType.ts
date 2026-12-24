/** What the outcome of a review needs to know about a class of request. */
export interface ICandidateRequestType {
  /** Whether such a request means that the candidate was not acceptable. */
  readonly blocksAcceptance: boolean;
}

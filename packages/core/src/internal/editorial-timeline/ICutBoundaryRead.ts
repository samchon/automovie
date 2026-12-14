/** One distinct boundary read of a planned edit. */
export interface ICutBoundaryRead {
  /** Index of the clip list among the plan's sources. */
  source: number;

  /** Shot-local second to sample. */
  time: number;

  /** Whether the read also marks channels whose sample is not a left limit. */
  outgoing: boolean;
}

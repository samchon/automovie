/** Public validation counts and independent diagnostics. */
export interface IKhronosIssues {
  /** Count of errors. */
  numErrors: number;
  /** Count of warnings. */
  numWarnings: number;
  /** Whether the validator omitted any diagnostics. */
  truncated: boolean;
  /** Diagnostics for actionable test failures. */
  messages: unknown[];
}

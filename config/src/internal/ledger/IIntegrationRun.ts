/** One run of a member's integration suites. */
export interface IIntegrationRun {
  /** Workspace member as `pnpm test:integration` names it. */
  readonly member: string;

  /** The share of its files that the run plays, such as `1/2`. */
  readonly shard: string;
}

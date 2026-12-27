/** What the launcher hands to one production command. */
export interface IHostCommandContext {
  /** The production's folder. */
  readonly root: string;

  /** Tokens after the command name, in their original order. */
  readonly args: readonly string[];

  /** The launcher's executable, whether or not it is built. */
  readonly executable: string;

  /** Aborted on the first SIGINT or SIGTERM received while the command runs. */
  readonly signal: AbortSignal;
}

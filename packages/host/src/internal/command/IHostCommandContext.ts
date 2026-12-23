/** What the launcher hands to one production command. */
export interface IHostCommandContext {
  /** The production's folder. */
  readonly root: string;

  /** Tokens after the command name, in their original order. */
  readonly args: readonly string[];

  /** Folder of the launcher's running command module. */
  readonly commandDirectory: string;
}

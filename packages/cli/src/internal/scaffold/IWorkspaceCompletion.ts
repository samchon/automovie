/** A workspace file with the text that it gets. */
export interface IWorkspaceCompletion {
  /** The file as the command names it. */
  readonly file: string;

  /** The file to which it leads. */
  readonly target: string;

  /** Its text as it was read. */
  readonly source: string;

  /** Its text with the entries that it lacked. */
  readonly next: string;
}

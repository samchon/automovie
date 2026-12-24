/** Ordered file patterns ready to test paths relative to one root. */
export interface IFileSelection {
  /** Whether the patterns select a file. */
  matches(file: string): boolean;

  /** Whether a folder can hold a selected file. */
  enters(folder: string): boolean;
}

/** What an installation did with AutoMovie's instructions. */
export interface IInstructionInstallation {
  /** Files that now hold this version's text. */
  written: string[];

  /** Shipped files left as they are, because they hold another text. */
  changed: string[];

  /** Changed files of an earlier version that this one no longer ships. */
  retired: string[];

  /** Unchanged files of an earlier version that this one no longer ships. */
  removed: string[];
}

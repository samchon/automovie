/** One shipped file: where the package holds it and where it is installed. */
export interface IScaffoldFile {
  /** Path from the package, with forward slashes. */
  readonly source: string;

  /** Path from the installation, with forward slashes. */
  readonly target: string;
}

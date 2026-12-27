/** The page program of a production that links the SDK to its sources. */
export interface ILinkedDrawProgram {
  /** The package name the page's script imports the program by. */
  name: string;

  /** Vite's dependency cache for this program alone. */
  cacheDir: string;

  /**
   * Keep the program for later runs once Vite has bundled it.
   *
   * @param files The files that the bundle was made from, by their full paths.
   */
  keep(files: readonly string[]): void;

  /** End this run's use, and remove a program that was not kept with its bundle. */
  remove(): void;
}

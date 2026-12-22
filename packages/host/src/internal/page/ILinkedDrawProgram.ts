/** The page program of a production that links the SDK to its sources. */
export interface ILinkedDrawProgram {
  /** The package name the page's script imports the program by. */
  name: string;

  /** Vite's dependency cache for this run alone. */
  cacheDir: string;

  /** Remove the program and its bundle. */
  remove(): void;
}

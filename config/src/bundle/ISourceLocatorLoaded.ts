/** A bundled source that reads its own location. */
export interface ISourceLocatorLoaded {
  contents: string;
  loader: "js";
  resolveDir: string;
}

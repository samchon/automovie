/**
 * The part of the esbuild module that writes a source as JavaScript.
 *
 * It names only what every esbuild release shares, so a caller may bundle with
 * a release of its own.
 */
export interface ISourceTransformer {
  /** Write a source as JavaScript, with a text in the place of each free name. */
  transform(
    source: string,
    options: ISourceTransformer.IOptions,
  ): Promise<{ code: string }>;
}
export declare namespace ISourceTransformer {
  /** How the source is read and written. */
  export interface IOptions {
    loader: "ts" | "tsx";
    jsx: "automatic";
    sourcefile: string;
    sourcemap: "inline";
    sourcesContent: boolean;
    define: Record<string, string>;
  }
}

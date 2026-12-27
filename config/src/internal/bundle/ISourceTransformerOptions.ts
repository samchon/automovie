/** How a source is read and written by the esbuild transformer. */
export interface ISourceTransformerOptions {
  loader: "ts" | "tsx";
  jsx: "automatic";
  sourcefile: string;
  sourcemap: "inline";
  sourcesContent: boolean;
  define: Record<string, string>;
}

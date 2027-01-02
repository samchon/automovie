/** Bundle settings shared by the workspace package entries. */
export interface IRolldownConfig {
  readonly input: Readonly<Record<string, string>>;
  readonly external: (id: string) => boolean;
  readonly output: IRolldownOutput;
}

interface IRolldownOutput {
  readonly dir: string;
  readonly format: "esm";
  readonly sourcemap: boolean;
  readonly entryFileNames: string;
  readonly chunkFileNames: string;
}

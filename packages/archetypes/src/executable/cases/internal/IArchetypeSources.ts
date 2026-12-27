/** Read access to the files of one package, without executing any of them. */
export interface IArchetypeSources {
  /**
   * Text of a file, or `undefined` when there is none.
   *
   * @param path Path from the package root, with forward slashes.
   */
  readonly read: (path: string) => string | undefined;

  /**
   * Files that may call the package, by path from the repository root. A path
   * inside `packages/archetypes/` is internal and any other is a production use.
   */
  readonly readers: ReadonlyMap<string, string>;
}

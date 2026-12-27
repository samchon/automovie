/** Names one public call of the package, or one export that has no call. */
export interface IArchetypeCall {
  /** Declaring file, from `packages/archetypes/src/`. */
  readonly module: string;

  /** Public export name. */
  readonly exportName: string;

  /** Exported function of the namespace, or `null` for an export without one. */
  readonly method: string | null;
}

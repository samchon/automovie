/** One reading of the production, its browser and its machine. */
export interface IRenderInputs {
  /** All inputs, including files outside the compiled schedule. */
  readonly identity: string;
  /** Browser, machine and build settings shared by every frame. */
  readonly environment: string;
  /** Production-relative paths and the digests used for the full identity. */
  readonly files: ReadonlyMap<string, string>;
}

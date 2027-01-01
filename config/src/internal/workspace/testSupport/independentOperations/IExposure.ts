/** One top-level exposure of a public entry or forwarded module. */
export interface IExposure {
  readonly name: string;
  readonly file: string;
  readonly kind: string;
  readonly value: boolean;
  readonly type: boolean;
  readonly operations: readonly string[];
  /** Public member paths bound directly to imported function definitions. */
  readonly aliases?: ReadonlyMap<string, string>;
}

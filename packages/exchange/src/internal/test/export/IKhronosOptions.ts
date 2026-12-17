/** Resolve each validator dependency from the emitted delivery. */
export interface IKhronosOptions {
  /** Portable document name used to resolve relative resources. */
  uri: string;
  /** Whether the report includes the validation date. */
  writeTimestamp: boolean;
  /** Maximum reported issue count. Zero requests every issue. */
  maxIssues: number;
  /** Resolve one URI relative to the main document. */
  externalResourceFunction(uri: string): Promise<Uint8Array>;
}

import type { IAssemblyContactResult } from "./IAssemblyContactResult";

/** Complete means every pair was measured. Clean also requires every predicate to pass. */
export interface IAssemblyContactReport {
  readonly producer: string;
  readonly complete: boolean;
  readonly clean: boolean;
  /** @minimum 0 */
  readonly measurements: number;
  /** @minimum 0 */
  readonly preparations: number;
  readonly results: readonly IAssemblyContactResult[];
}

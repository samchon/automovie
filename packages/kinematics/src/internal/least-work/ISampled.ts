import type { IReserveWitness } from "./IReserveWitness";
import type { ISampledRow } from "./ISampledRow";

/** A statement as it was read at one second. */
export interface ISampled {
  /** The second. */
  readonly second: number;

  /** Present for a failed support reading. */
  readonly reserve?: IReserveWitness;

  /** Its rows. */
  readonly rows: readonly ISampledRow[];

  /** The row of which most is missing, or `null` without rows. */
  readonly worst: ISampledRow | null;

  /** What is missing there, above a greatest value and negative below a least one. */
  readonly remains: number;

  /** The same as a count of tolerances. Above 1 the statement does not hold. */
  readonly weight: number;
}

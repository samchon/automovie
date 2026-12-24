import type { IReadingFinding } from "./IReadingFinding";
import type { IReadingRemedy } from "./IReadingRemedy";

/** Everything that a reader has found so far, in the order in which it looked. */
export interface IReadingReport {
  /** Name of the service as it is registered. */
  readonly producer: string;

  /** What cannot be read as it stands, so that something has to be changed or left out. */
  readonly errors: IReadingFinding[];

  /** What is read all the same, although the result differs from the declaration. */
  readonly told: IReadingFinding[];

  /** What changes nothing. */
  readonly warnings: IReadingFinding[];

  /** What the check itself proposes for one of the errors. */
  readonly remedies: Map<IReadingFinding, IReadingRemedy>;
}

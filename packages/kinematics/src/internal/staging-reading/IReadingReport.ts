import type { IReadingFinding } from "./IReadingFinding";

/** Everything that a reader has found so far, in the order in which it looked. */
export interface IReadingReport {
  /** Name of the service as it is registered. */
  readonly producer: string;

  /** What refuses the declaration. */
  readonly errors: IReadingFinding[];

  /** What does not refuse it. */
  readonly warnings: IReadingFinding[];
}

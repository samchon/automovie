import type { IEnvironmentNeed } from "./IEnvironmentNeed";

/**
 * One result of a compilation with the results it reads.
 *
 * Steps run once each, in the order their needs require. A step whose need was
 * refused does not run, because the refusal already names the cause.
 */
export interface IEnvironmentStep {
  /** Its key, from `keyEnvironmentResult`. */
  readonly id: string;

  /** What it reads, with the place of each reference in the declaration. */
  readonly needs: readonly IEnvironmentNeed[];

  /**
   * Compute the result.
   *
   * @param read Returns the result of a key in `needs`.
   * @returns The result, or `undefined` after it reported why there is none.
   */
  readonly run: (read: <Value>(id: string) => Value) => unknown;
}

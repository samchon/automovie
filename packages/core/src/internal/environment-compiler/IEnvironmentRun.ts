import type { IEnvironmentFinding } from "./IEnvironmentFinding";

/** A step once run, with everything its result was computed from. */
export interface IEnvironmentRun {
  /**
   * What the step was made from, as `sameModelValue` compares it with a
   * supplied model by identity.
   */
  readonly source: unknown;

  /** The keys it read. */
  readonly needs: readonly string[];

  /** What it read under them. */
  readonly inputs: readonly unknown[];

  /** Its result; `undefined` when it was refused. */
  readonly value: unknown;

  /** What it reported. */
  readonly findings: readonly IEnvironmentFinding[];
}

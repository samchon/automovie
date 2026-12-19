import type { IEnvironmentFinding } from "./IEnvironmentFinding";

/** A step once run, with everything its result was computed from. */
export interface IEnvironmentRun {
  /** What the step was made from, as {@link sameEnvironmentValue} compares it. */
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

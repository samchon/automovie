import type { StagedFinding } from "../staged-answers/StagedFinding";

/** A joint movement, or the nearest one. */
export interface IHeldAnswer {
  readonly values: readonly number[];

  /** Metres by which the contacts would have to reach farther to bear it, 0 where they do. */
  readonly reach: number;

  readonly findings: readonly StagedFinding[];
}

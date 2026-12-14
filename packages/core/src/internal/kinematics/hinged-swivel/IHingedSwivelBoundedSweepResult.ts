import type { IHingedSwivelScore } from "./IHingedSwivelScore";

/** The result of the prepared sweep. */
export interface IHingedSwivelBoundedSweepResult<T extends IHingedSwivelScore> {
  chosen: T | null;
  skipped: boolean;
}

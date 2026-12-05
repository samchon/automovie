import type { IHingedSwivelScore } from "./IHingedSwivelScore";
import type { IHingedSwivelBoundedBranch } from "./IHingedSwivelBoundedBranch";

/** The argument of the prepared sweep. */
export interface IHingedSwivelBoundedSweepProps<T extends IHingedSwivelScore> {
  branches: readonly IHingedSwivelBoundedBranch<T>[];
  incumbent?: number;
}

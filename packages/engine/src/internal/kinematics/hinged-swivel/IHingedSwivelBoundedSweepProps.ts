import type { IHingedSwivelBoundedBranch } from "./IHingedSwivelBoundedBranch";
import type { IHingedSwivelScore } from "./IHingedSwivelScore";

/** The argument of the prepared sweep. */
export interface IHingedSwivelBoundedSweepProps<T extends IHingedSwivelScore> {
  branches: readonly IHingedSwivelBoundedBranch<T>[];
  incumbent?: number;
}

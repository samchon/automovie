import type { IHingedSwivelPoleBranch } from "./IHingedSwivelPoleBranch";

/** The argument of the prepared search. */
export interface IHingedSwivelPoleSearchProps<T> {
  branches: readonly IHingedSwivelPoleBranch<T>[];

  /** The swivel a branch starts at, by the branch's place; null for none. */
  pole: (branch: number) => number | null;
}

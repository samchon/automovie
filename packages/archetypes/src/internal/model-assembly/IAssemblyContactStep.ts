import type { IAssemblyContactRelation } from "./IAssemblyContactRelation";

/** The canonical measurement slot, projected into one declaration order. */
export interface IAssemblyContactStep {
  readonly relation: IAssemblyContactRelation;
  /** Invalid declarations own no pair and demand neither of their parts. */
  readonly slot: number | null;
  readonly reversed: boolean;
}

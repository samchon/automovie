import type { IAssemblyContactRelation } from "./IAssemblyContactRelation";

/** The canonical measurement slot, projected into one declaration order. */
export interface IAssemblyContactStep {
  readonly relation: IAssemblyContactRelation;
  readonly slot: number;
  readonly reversed: boolean;
}

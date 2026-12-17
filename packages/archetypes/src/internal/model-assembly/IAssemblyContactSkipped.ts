import type { IAssemblyContactRelation } from "./IAssemblyContactRelation";

/** Skipped pair, without a numerical verdict. */
export interface IAssemblyContactSkipped {
  readonly relation: IAssemblyContactRelation;
  readonly status: "skipped";
  readonly reason: "limit";
}

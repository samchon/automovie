import type { IAssemblyContactRelation } from "./IAssemblyContactRelation";

/** Unsupported pair, without a numerical verdict. */
export interface IAssemblyContactUnsupported {
  readonly relation: IAssemblyContactRelation;
  readonly status: "unsupported";
  readonly reasons: readonly string[];
}

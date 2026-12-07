import type { INode } from "./INode";

/** The scaled interval and states for one Gauss–Legendre evaluation. */
export interface IQuadrature {
  readonly half: number;
  readonly nodes: readonly INode[];
}

import type { IHumanModeBBasisEntry } from "./IHumanModeBBasisEntry";

/**
 * A bank of fixed-topology Mode-B shape basis components `B_k` sampled onto
 * one master mesh (#5154).
 */
export interface IHumanModeBBasis {
  /** Master mesh vertex count that every entry's indices and deltas target. */
  readonly vertexCount: number;

  /** Ordered basis components, each with a unique name. */
  readonly entries: readonly IHumanModeBBasisEntry[];
}

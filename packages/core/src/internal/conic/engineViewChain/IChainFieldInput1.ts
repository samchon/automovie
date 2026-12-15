import type { ChainScalarJet1 } from "./ChainScalarJet1";

/**
 * First-order (`D1`) field inputs of a view chain at one station.
 */
export interface IChainFieldInput1 {
  /** Control points along the station: `[u_jet, v_jet]` per corner. */
  readonly points: readonly (readonly [ChainScalarJet1, ChainScalarJet1])[];

  /** Control tangents along the station: `[tu_jet, tv_jet]` per corner. */
  readonly tangents: readonly (readonly [ChainScalarJet1, ChainScalarJet1])[];

  /** Arc shoulders `rho in (0, 1)` along the station. */
  readonly shoulders: readonly ChainScalarJet1[];
}

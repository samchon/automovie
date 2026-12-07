import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";

export interface IXpbdSupportComplementaritySet {
  readonly rows: readonly Pick<AutoMovieEngineXpbdArticulation.IRow, "lower">[];
  readonly patches: readonly AutoMovieEngineXpbdArticulation.IPatch[];
}

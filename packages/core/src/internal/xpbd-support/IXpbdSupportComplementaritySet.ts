import type { AutoMovieCoreXpbdArticulation } from "../../physics/AutoMovieCoreXpbdArticulation";

export interface IXpbdSupportComplementaritySet {
  readonly rows: readonly Pick<AutoMovieCoreXpbdArticulation.IRow, "lower">[];
  readonly patches: readonly AutoMovieCoreXpbdArticulation.IPatch[];
}

import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";

/**
 * What a pool table's bed and pockets measure where its author says nothing,
 * metres. They are estimated: the rules ask only that a pocket hold six balls,
 * which stand in two layers of three in one this deep and wide.
 */
export const CUE_TABLE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeCueTable.Shape, number>
> = {
  bedDepth: 0.09,
  pocket: 0.075,
  bagWall: 0.004,
  bagDepth: 0.16,
};

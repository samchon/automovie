import type { IFurnishPiece } from "./IFurnishPiece";

/** Pieces that stand by their relations to each other. */
export interface IFurnishSet {
  /** The pieces as stated. */
  readonly pieces: readonly IFurnishPiece[];

  /** The same pieces, each after the one that its relation names. */
  readonly order: readonly IFurnishPiece[];
}

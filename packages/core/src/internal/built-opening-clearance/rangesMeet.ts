import type { ILeaf } from "./ILeaf";
import type { IPiece } from "./IPiece";

/*
 * Whether a leaf's height range and a piece's share a height.
 */
export function rangesMeet(leaf: ILeaf, piece: IPiece): boolean {
  return leaf.low <= piece.high && piece.low <= leaf.high;
}

import type { ISparseLdl } from "./ISparseLdl";

/** One block of a factor that no other block is coupled to. */
export interface ISparseLdlPart {
  /** Row of the whole matrix for each row of the block, in the order of the factor. */
  readonly members: Int32Array;

  /** The factor of the block alone, whose rows are positions in `members`. */
  readonly factor: ISparseLdl;
}

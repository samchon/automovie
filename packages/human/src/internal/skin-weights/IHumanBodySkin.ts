import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/** The binding of the body's skin. */
export interface IHumanBodySkin {
  /** Eight palette slots per vertex, aligned with `weights`. */
  readonly boneIndices: number[];

  /** Eight influences per vertex. */
  readonly weights: number[];

  /**
   * One vertex of each piece of skin that sees no bone from inside the body. Such a piece
   * follows its nearest bones.
   */
  readonly borrowed: readonly number[];

  /** The folds of its poses. */
  readonly correctives: IAutoMovieMeshSkinCorrectives;
}

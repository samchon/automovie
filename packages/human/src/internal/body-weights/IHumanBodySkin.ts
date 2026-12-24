import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/** The binding of the body's skin. */
export interface IHumanBodySkin {
  /** Eight palette slots per vertex, aligned with `weights`. */
  readonly boneIndices: number[];

  /** Eight influences per vertex. */
  readonly weights: number[];

  /** The correctives of its poses, unless every vertex was anchored. */
  readonly correctives: IAutoMovieMeshSkinCorrectives | undefined;
}

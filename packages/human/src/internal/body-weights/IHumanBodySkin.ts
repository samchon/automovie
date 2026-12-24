import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/** The binding of the body's skin. */
export interface IHumanBodySkin {
  /** Eight palette slots per vertex, aligned with `weights`. */
  readonly boneIndices: number[];

  /** Eight influences per vertex. */
  readonly weights: number[];

  /** Vertices that no weight reached along the skin and that follow the nearest weighted one. */
  readonly borrowed: readonly number[];

  /** Vertices that had no weight and are drawn with the hips, or the first joint. */
  readonly unbound: readonly number[];

  /** The correctives of its poses, unless every vertex was anchored. */
  readonly correctives: IAutoMovieMeshSkinCorrectives | undefined;
}

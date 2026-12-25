import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * The opening of triangles that a mixture of expressions turns over
 * (`prepareHumanSkinOpening`). Every pose is the whole skin in metres.
 */
export interface IHumanSkinOpening {
  /** The judged triangles with a corner that moves. */
  faces(moved: Uint8Array): Int32Array;

  /**
   * Area at rest of the triangles that the mixture turns over and neither part
   * does, square metres. Without a mixture the shifts of both parts are added.
   */
  turned(
    mixed: ArrayLike<number> | null,
    parts: IHumanSkinOpening.IPair,
    faces: ArrayLike<number>,
  ): number;

  /** The least shift that opens those triangles, by the first copy of each vertex that it may move. */
  open(
    mixed: ArrayLike<number>,
    parts: IHumanSkinOpening.IPair,
    faces: ArrayLike<number>,
    maxRounds?: number,
  ): Map<number, AutoMovieVector3Tuple>;
}
export namespace IHumanSkinOpening {
  /** The skin under each of two expressions alone. */
  export type IPair = readonly [first: ArrayLike<number>, second: ArrayLike<number>];
}

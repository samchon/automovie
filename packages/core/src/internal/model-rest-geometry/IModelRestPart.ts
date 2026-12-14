import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One part placed at rest in model space.
 */
export interface IModelRestPart {
  /**
   * The part's vertices in model metres, in mesh order.
   */
  points: IAutoMovieVector3[];

  /**
   * Triangle vertex indices into `points`, every three one triangle, or null
   * when the vertices are taken in order.
   */
  indices: readonly number[] | null;

  /**
   * Whether the part's own transform mirrors it, which reverses which side
   * of each triangle faces out.
   */
  mirrored: boolean;
}

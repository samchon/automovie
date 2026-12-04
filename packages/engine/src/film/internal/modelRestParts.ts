import type { IAutoMovieModel, IAutoMovieVector3 } from "@automovie/interface";

import { visitModelRestVertices } from "./visitModelRestVertices";

/*
 * Materialize the placed vertices and triangle topology of each rest part.
 */
export function modelRestParts(model: IAutoMovieModel): modelRestParts.IPart[] {
  const parts: modelRestParts.IPart[] = [];
  let points: IAutoMovieVector3[] = [];
  visitModelRestVertices(
    model,
    (point: IAutoMovieVector3): void => {
      points.push(point);
    },
    (indices: readonly number[] | null, mirrored: boolean): void => {
      parts.push({ points, indices, mirrored });
      points = [];
    },
  );
  return parts;
}

/*
 * The records modelRestParts returns.
 */
export namespace modelRestParts {
  /*
   * One part placed at rest in model space.
   */
  export interface IPart {
    /*
     * The part's vertices in model metres, in mesh order.
     */
    points: IAutoMovieVector3[];

    /*
     * Triangle vertex indices into `points`, every three one triangle, or null
     * when the vertices are taken in order.
     */
    indices: readonly number[] | null;

    /*
     * Whether the part's own transform mirrors it, which reverses which side
     * of each triangle faces out.
     */
    mirrored: boolean;
  }
}

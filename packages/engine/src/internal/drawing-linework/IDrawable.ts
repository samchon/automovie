import type { IAutoMovieDrawingTriangle } from "@automovie/interface";

/*
 * One thing the view draws, reduced to what drafting needs to know about it.
 */
export interface IDrawable {
  id: string;
  kind: string;
  space: string | null;
  triangles: IAutoMovieDrawingTriangle[];
}

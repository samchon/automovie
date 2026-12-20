import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Realize one rigid part's drawing at the requested joint coordinates.
 * Refuse an unknown part, an absent drawing or a required deformation.
 */
export interface IAutoMovieModelMeshRequest {
  readonly type: "mesh";
  /** Qualified part id. */
  readonly part: string;
  readonly state: IAutoMovieModelReader.IState;
}

import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Realize one part's drawing at the requested joint coordinates. The drawing
 * may include positions resolved from its declared morph targets at that pose.
 * Refuse an unknown part, an absent drawing, an unknown target or deformation
 * that still needs skinning or contact information.
 */
export interface IAutoMovieModelMeshRequest {
  readonly type: "mesh";
  /** Qualified part id. */
  readonly part: string;
  readonly state: IAutoMovieModelReader.IState;
}

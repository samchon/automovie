import type { IAutoMovieSolidMeshConstraints } from "@automovie/interface";

/*
 * A directed boundary occurrence in an explicit native cover.
 */
export interface IOpenSolidMeshEdge extends IAutoMovieSolidMeshConstraints.ISegment {
  /*
   * Whether this exposed edge belongs only to the sampling domain.
   */
  domain: boolean;
}

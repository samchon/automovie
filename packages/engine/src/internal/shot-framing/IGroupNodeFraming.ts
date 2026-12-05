import { IAutoMovieSubjectBox, IAutoMovieVector3 } from "@automovie/interface";

/**
 * A resolved group node's fixed extent and current placement reader.
 */
export interface IGroupNodeFraming {
  /**
   * The placed node id.
   */
  node: string;
  /**
   * Its model-space rest, rig or stand-in extent.
   */
  extent: IAutoMovieSubjectBox;
  /**
   * Its staged or actor-driven base.
   */
  at: (seconds: number) => IAutoMovieVector3;
}

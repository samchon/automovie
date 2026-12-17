import type {
  IAutoMovieBuiltEnvironment,
  IAutoMoviePropSpec,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Geometry, logical stations and prop facts for one lift at rest. Each prop
 * references its model in the design. Anchors locate fixed attachments in
 * world metres.
 */
export interface IBuildLiftEnvironmentResult {
  /**
   * Built design owning shaft, landings, and connector.
   */
  environment: IAutoMovieBuiltEnvironment;

  /**
   * The fixed landing and moving cab support props, plus the fixed call
   * plates.
   */
  props: IAutoMoviePropSpec[];

  /**
   * World-space sill, call and approach points keyed by stop.
   */
  anchors: Readonly<Record<string, IAutoMovieTransform>>;
}

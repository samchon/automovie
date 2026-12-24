import type {
  IAutoMovieConstraintError,
  IAutoMovieMeasureRenderSimulation,
  IAutoMovieModel,
  IAutoMovieRenderSubject,
  IAutoMovieResolveShadowProfile,
} from "@automovie/interface";

/**
 * The subject, the shadow casters and the opaque counts so far.
 */
export interface IMeasureRenderPassesProps {
  byId: ReadonlyMap<string, IAutoMovieModel>;
  errors: IAutoMovieConstraintError[];
  subject: IAutoMovieRenderSubject;

  /**
   * The lights that render a shadow map.
   */
  casters: readonly IAutoMovieResolveShadowProfile.ICaster[];

  /**
   * Draw calls every earlier phase counted, the opaque frame.
   */
  drawCalls: number;

  /**
   * Triangles every earlier phase counted, the opaque frame.
   */
  triangles: number;

  /**
   * Appends one owner row.
   */
  add: IAutoMovieMeasureRenderSimulation.IProps["add"];
}

import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveCenterOfMass,
} from "@automovie/interface";

/**
 * The mass model of a body.
 * Parameter body: The body.
 * Returns: The body's canonical segment model, prepared when that body is
 * created.
 */
export function model(
  body: Pick<IAutoMovieMotionHumanBody, "massModel">,
): IAutoMovieResolveCenterOfMass.IModel {
  return body.massModel;
}

import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/** Read a posed model's contacts, colliders and span ends in model space. */
export function readFilmPropModel(
  model: IAutoMovieMotionHumanObject.IModel,
): IAutoMovieMotionHumanProp.IPosed {
  const shapes: readonly IAutoMoviePhysicalShape[] | undefined =
    model.shapes?.();
  return {
    affordances: model.affordances ?? [],
    ...(shapes === undefined ? {} : { shapes }),
    ...(model.span === undefined ? {} : { span: model.span.bind(model) }),
  };
}

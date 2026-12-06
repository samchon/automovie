import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/**
 * Read the posed affordances, colliders and span endpoints in model space.
 */
export function readHumanObjectPosedModel(
  model: IAutoMovieMotionHumanObject.IModel,
): IAutoMovieMotionHumanProp.IPosed {
  const shapes: IAutoMoviePhysicalShape[] | undefined = model.shapes?.();
  return {
    affordances: model.affordances ?? [],
    ...(shapes === undefined ? {} : { shapes }),
    ...(model.span === undefined ? {} : { span: model.span.bind(model) }),
  };
}

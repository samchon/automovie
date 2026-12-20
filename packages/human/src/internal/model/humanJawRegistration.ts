import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

/** Detach measured tuples before publishing the child preparation request. */
export function humanJawRegistration(
  input: IAutoMovieCompilerQueryContext.IData<IAutoMovieHumanPreparedSkinJaw.IRegistration>,
): IAutoMovieHumanPreparedSkinJaw.IRegistration {
  function excursion(
    item: IAutoMovieCompilerQueryContext.IData<IAutoMovieHumanPreparedSkinJaw.IExcursion>,
  ): IAutoMovieHumanPreparedSkinJaw.IExcursion {
    return { rotation: [...item.rotation], slide: [...item.slide] };
  }
  return {
    type: input.type,
    head: { ...input.head },
    leftCondyle: [...input.leftCondyle],
    rightCondyle: [...input.rightCondyle],
    occlusalForward: [...input.occlusalForward],
    opening: { ...input.opening, slide: [...input.opening.slide] },
    ...(input.lateral ? { lateral: {
      left: excursion(input.lateral.left),
      right: excursion(input.lateral.right),
    } } : {}),
    ...(input.protrusion ? { protrusion: excursion(input.protrusion) } : {}),
  };
}

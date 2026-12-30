import type { IAutoMoviePartSpace } from "@automovie/interface";

/** Keep the child and its bindings when a template supplies a new placement relation. */
export function childFields(
  { name, space, seed, values, bindings, scale, ride, location }: IAutoMoviePartSpace.IChildCommon,
): IAutoMoviePartSpace.IChildCommon {
  return {
    name, space,
    ...(seed === undefined ? {} : { seed }),
    ...(values === undefined ? {} : { values }),
    ...(bindings === undefined ? {} : { bindings }),
    ...(scale === undefined ? {} : { scale }),
    ...(ride === undefined ? {} : { ride }),
    ...(location === undefined ? {} : { location }),
  };
}

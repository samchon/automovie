import type { IAutoMovieHumanSiteViewPart } from "@automovie/interface";

export function lazy<T>(
  factory: IAutoMovieHumanSiteViewPart.LazyFactory<T>,
  owner: IAutoMovieHumanSiteViewPart.LazyOwner = (): undefined => undefined,
): IAutoMovieHumanSiteViewPart.LazyResult<T> {
  let prepared: ILazyPrepared<T> | undefined;
  return (): T => {
    const current: unknown = owner();
    if (prepared === undefined || prepared.owner !== current)
      prepared = { owner: current, value: factory() };
    return prepared.value;
  };
}

interface ILazyPrepared<T> {
  owner: unknown;
  value: T;
}

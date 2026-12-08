import type { IAutoMovieHumanSiteViewPart } from "@automovie/interface";

/** Retain one call-owned prepared source until its explicit generating owner changes. No geometry or cache is global; child sources are invalidated when a coupled parent is replaced. */
export function humanSiteViewPartLazy<T>(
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

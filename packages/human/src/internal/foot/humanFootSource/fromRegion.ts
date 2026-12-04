import type { IAutoMovieHumanFootSource } from "@automovie/interface";

import { prepare } from "./prepare";

export function fromRegion(
  region: IAutoMovieHumanFootSource.IRegion,
  resolve: IAutoMovieHumanFootSource.FromRegionResolve,
): IAutoMovieHumanFootSource.IRegional {
  const owner: IAutoMovieHumanFootSource.IRegional = {
    name: region.name,
    axis: region.axis,
    region,
    part: { name: region.name, axis: region.axis },
    complete: (): IAutoMovieHumanFootSource.IComplete => prepare(resolve()),
  };
  return owner;
}

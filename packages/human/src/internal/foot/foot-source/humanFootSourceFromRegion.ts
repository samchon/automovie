import type { IAutoMovieHumanFootSource } from "@automovie/interface";

import { humanFootSourcePrepare } from "./humanFootSourcePrepare";

/**
 * Borrow a retained interval while keeping explicit full-parent demand
 * truthful.
 */
export function humanFootSourceFromRegion(
  region: IAutoMovieHumanFootSource.IRegion,
  resolve: IAutoMovieHumanFootSource.FromRegionResolve,
): IAutoMovieHumanFootSource.IRegional {
  const owner: IAutoMovieHumanFootSource.IRegional = {
    name: region.name,
    axis: region.axis,
    region,
    part: { name: region.name, axis: region.axis },
    complete: () => {
      const original = resolve();
      return original.success
        ? { success: true, value: humanFootSourcePrepare(original.value) }
        : original;
    },
  };
  return owner;
}

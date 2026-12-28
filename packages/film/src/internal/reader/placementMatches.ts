import type { IAutoMovieStagingBody } from "@automovie/interface";

import { samePath } from "../staged/samePath";

export function placementMatches(
  placement: { readonly path: readonly string[]; readonly iterations: readonly number[] },
  source: IAutoMovieStagingBody.IPlacement,
): boolean {
  return samePath(source.path, placement.path) &&
    source.iterations.length === placement.iterations.length &&
    source.iterations.every((index, i): boolean => index === placement.iterations[i]);
}

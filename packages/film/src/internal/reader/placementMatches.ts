import type { IAutoMovieStagingBody } from "@automovie/interface";

export function placementMatches(
  placement: { readonly path: readonly string[]; readonly iterations: readonly number[] },
  source: IAutoMovieStagingBody.IPlacement,
): boolean {
  return source.path.length === placement.path.length &&
    source.path.every((part, i): boolean => part === placement.path[i]) &&
    source.iterations.length === placement.iterations.length &&
    source.iterations.every((index, i): boolean => index === placement.iterations[i]);
}

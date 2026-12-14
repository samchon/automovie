import type {
  IAutoMovieBuiltElement,
  IAutoMovieBuiltEnvironment,
} from "@automovie/interface";

export function environmentUnclaimedElements(
  environment: IAutoMovieBuiltEnvironment,
): string[] {
  return environment.elements
    .filter(
      (element: IAutoMovieBuiltElement): boolean =>
        element.space === null && element.parent === null,
    )
    .map(
      (element: IAutoMovieBuiltElement): string =>
        `${environment.id}/${element.id}`,
    );
}

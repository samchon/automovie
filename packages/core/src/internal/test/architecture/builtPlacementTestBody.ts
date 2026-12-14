import type { IAutoMovieBuiltPlacementBodyLocator } from "@automovie/interface";

/** Construct an element or population body locator for the placement query. */
export function builtPlacementTestBody(
  kind: IAutoMovieBuiltPlacementBodyLocator["kind"],
  id: string,
): IAutoMovieBuiltPlacementBodyLocator {
  return kind === "element" ? { kind, id } : { kind, id };
}

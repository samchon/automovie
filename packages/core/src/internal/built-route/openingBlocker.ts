import type {
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltRouteOpeningWithoutConnector,
} from "@automovie/interface";

/** Report that a declared opening has no route connector. */
export function openingBlocker(
  opening: IAutoMovieBuiltOpening,
  from: string,
  to: string,
): IAutoMovieBuiltRouteOpeningWithoutConnector {
  return { type: "opening-without-connector", opening: opening.id, from, to };
}

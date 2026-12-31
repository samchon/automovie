import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRouteManner,
} from "@automovie/interface";

/** A carried section without a declared support uses its carrier. */
export function sectionSupport(
  section: IAutoMovieEnvironmentRouteGraph.ISection,
): IAutoMovieRouteManner.Support {
  return section.support ?? (section.kind === "carried" ? "carrier" : "floor");
}
